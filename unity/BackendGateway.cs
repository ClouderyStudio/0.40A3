// -----------------------------------------------------------------------------
// BackendGateway.cs — 统一网关：HTTP、鉴权、WebSocket、心跳、主线程调度
// 不修改任何原有游戏类；仅由 BackendBootstrap 挂载。
// -----------------------------------------------------------------------------
using System;
using System.Collections;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;

namespace Backend.Runtime
{
    public class BackendGateway : MonoBehaviour
    {
        public static BackendGateway Instance { get; private set; }

        public BackendConfig Config;
        public string Token { get; private set; }
        public string UserId { get; private set; }
        public bool Ready { get; private set; }

        readonly ConcurrentQueue<Action> _main = new ConcurrentQueue<Action>();
        readonly List<WsConnection> _sockets = new List<WsConnection>();

        public IChatService Chat { get; private set; }
        public IMatchService Match { get; private set; }
        public IRemoteAssetService RemoteAssets { get; private set; }

        void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        void Update()
        {
            Action a;
            int guard = 0;
            while (_main.TryDequeue(out a) && guard++ < 200)
            {
                try { a(); } catch (Exception e) { Debug.LogWarning("[Backend] dispatch: " + e.Message); }
            }
        }

        void OnDestroy()
        {
            foreach (var s in _sockets) s.Close();
            _sockets.Clear();
        }

        public void Dispatch(Action a) { if (a != null) _main.Enqueue(a); }

        /// <summary>启动：登录 → 拉配置 → 创建三个 Service（全部通过接口暴露）。</summary>
        public void Initialize(BackendConfig cfg, Action<bool> onReady = null)
        {
            Config = cfg;
            if (Config == null || !Config.useSelfHostedBackend)
            {
                Debug.Log("[Backend] 自建后端未启用，沿用原有 Photon 通道");
                onReady?.Invoke(false);
                return;
            }
            StartCoroutine(Boot(onReady));
        }

        IEnumerator Boot(Action<bool> onReady)
        {
            yield return Login(null);
            if (string.IsNullOrEmpty(Token))
            {
                Debug.LogWarning("[Backend] 登录失败，回退到包内资源与原有联机通道");
                onReady?.Invoke(false);
                yield break;
            }
            object cfgResp = null;
            yield return Get("/v1/config", false, r => cfgResp = r);
            if (cfgResp != null) Config.ApplyRemote(SimpleJson.Data(cfgResp));

            Chat = new ChatService(this);
            Match = new MatchService(this);
            RemoteAssets = new RemoteAssetService(this);
            Ready = true;
            Debug.Log("[Backend] 网关就绪 region=" + Config.region + " version=" + Config.clientVersion);
            onReady?.Invoke(true);
        }

        // ------------------------------------------------------------- REST
        public IEnumerator Login(Action<bool> cb)
        {
            var body = new Dictionary<string, object>
            {
                { "deviceId", SystemInfo.deviceUniqueIdentifier },
                { "nickname", "玩家" }
            };
            object resp = null;
            yield return Post("/v1/auth/guest", body, false, r => resp = r);
            var data = SimpleJson.Data(resp);
            Token = SimpleJson.Str(data, "token", "");
            UserId = SimpleJson.Str(data, "userId", "");
            cb?.Invoke(!string.IsNullOrEmpty(Token));
        }

        public IEnumerator Get(string path, bool auth, Action<object> cb)
        {
            yield return Request(path, "GET", null, auth, cb);
        }

        public IEnumerator Post(string path, Dictionary<string, object> body, bool auth, Action<object> cb)
        {
            yield return Request(path, "POST", body, auth, cb);
        }

        public IEnumerator Delete(string path, bool auth, Action<object> cb)
        {
            yield return Request(path, "DELETE", null, auth, cb);
        }

        IEnumerator Request(string path, string method, Dictionary<string, object> body, bool needAuth, Action<object> cb)
        {
            string url = Config.Http(path);
            using (var req = new UnityWebRequest(url, method))
            {
                req.downloadHandler = new DownloadHandlerBuffer();
                req.timeout = Config.requestTimeoutSeconds;
                req.SetRequestHeader("Content-Type", "application/json");
                if (needAuth && !string.IsNullOrEmpty(Token))
                    req.SetRequestHeader("Authorization", "Bearer " + Token);
                if (body != null)
                {
                    byte[] raw = Encoding.UTF8.GetBytes(SimpleJson.Serialize(body));
                    req.uploadHandler = new UploadHandlerRaw(raw);
                }
                yield return req.SendWebRequest();
                if (req.isNetworkError || req.isHttpError)
                {
                    Debug.LogWarning("[Backend] " + method + " " + url + " -> " + req.responseCode + " " + req.error);
                    cb?.Invoke(null);
                    yield break;
                }
                object parsed = null;
                try { parsed = SimpleJson.Parse(req.downloadHandler.text); }
                catch (Exception e) { Debug.LogWarning("[Backend] JSON: " + e.Message); }
                cb?.Invoke(parsed);
            }
        }

        public IEnumerator DownloadBytes(string url, Action<byte[]> cb)
        {
            using (var req = UnityWebRequest.Get(Config.Http(url)))
            {
                req.timeout = Config.requestTimeoutSeconds;
                yield return req.SendWebRequest();
                if (req.isNetworkError || req.isHttpError) { cb?.Invoke(null); yield break; }
                cb?.Invoke(req.downloadHandler.data);
            }
        }

        // ------------------------------------------------------------- WebSocket
        public WsConnection OpenSocket(string path, Action<object> onMessage, Action onClose = null)
        {
            var c = new WsConnection(this, Config.Ws(path), onMessage, onClose);
            _sockets.Add(c);
            c.Open();
            return c;
        }

        // ------------------------------------------------------------- 内部 WS 封装
        public class WsConnection
        {
            readonly BackendGateway _gw;
            readonly string _url;
            readonly Action<object> _onMessage;
            readonly Action _onClose;
            ClientWebSocket _ws;
            CancellationTokenSource _cts;
            float _lastPing;

            public bool Connected { get { return _ws != null && _ws.State == WebSocketState.Open; } }

            public WsConnection(BackendGateway gw, string url, Action<object> onMessage, Action onClose)
            {
                _gw = gw; _url = url; _onMessage = onMessage; _onClose = onClose;
            }

            public void Open()
            {
                _cts = new CancellationTokenSource();
                Task.Run(() => Loop());
            }

            async Task Loop()
            {
                try
                {
                    _ws = new ClientWebSocket();
                    string sep = _url.Contains("?") ? "&" : "?";
                    await _ws.ConnectAsync(new Uri(_url + sep + "token=" + _gw.Token), _cts.Token);
                    _lastPing = Time.realtimeSinceStartup;
                    var buf = new byte[64 * 1024];
                    var sb = new StringBuilder();
                    while (!_cts.IsCancellationRequested && _ws.State == WebSocketState.Open)
                    {
                        var seg = new ArraySegment<byte>(buf);
                        var r = await _ws.ReceiveAsync(seg, _cts.Token);
                        if (r.MessageType == WebSocketMessageType.Close) break;
                        sb.Append(Encoding.UTF8.GetString(buf, 0, r.Count));
                        if (!r.EndOfMessage) continue;
                        string text = sb.ToString(); sb.Length = 0;
                        object parsed = null;
                        try { parsed = SimpleJson.Parse(text); } catch { }
                        if (parsed != null)
                        {
                            var p = parsed;
                            _gw.Dispatch(() => { if (_onMessage != null) _onMessage(p); });
                        }
                    }
                }
                catch (Exception e) { Debug.LogWarning("[Backend] WS: " + e.Message); }
                finally
                {
                    _gw.Dispatch(() => { if (_onClose != null) _onClose(); });
                }
            }

            public void Send(Dictionary<string, object> msg)
            {
                if (!Connected) return;
                string s = SimpleJson.Serialize(msg);
                byte[] b = Encoding.UTF8.GetBytes(s);
                try
                {
                    var task = _ws.SendAsync(new ArraySegment<byte>(b), WebSocketMessageType.Text, true, _cts.Token);
                    _ = task.ContinueWith(t =>
                    {
                        if (t.IsFaulted) Debug.LogWarning("[Backend] WS send: " + t.Exception);
                    });
                }
                catch (Exception e) { Debug.LogWarning("[Backend] WS send: " + e.Message); }
            }

            public void TickHeartbeat()
            {
                if (!Connected) return;
                if (Time.realtimeSinceStartup - _lastPing > _gw.Config.heartbeatSeconds)
                {
                    _lastPing = Time.realtimeSinceStartup;
                    Send(new Dictionary<string, object> { { "type", "ping" }, { "ts", DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() } });
                }
            }

            public void Close()
            {
                if (_cts != null) _cts.Cancel();
                if (_ws != null)
                {
                    try { _ws.Abort(); _ws.Dispose(); } catch { }
                    _ws = null;
                }
            }
        }

        void LateUpdate()
        {
            foreach (var s in _sockets) s.TickHeartbeat();
        }
    }
}
