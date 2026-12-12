// -----------------------------------------------------------------------------
// BackendGatewayWebGL.cs — Unity WebGL 平台网关（网页形态专用）
//
// 引擎不变：仍由 Unity 2019.4 / IL2CPP 驱动，仅把构建目标切到 WebGL(WASM)。
// 本文件是「必须重写的改动点」之一：WebGL 不支持 System.Net.WebSockets、
// System.Threading 与裸 socket，因此用 .jslib 桥接浏览器原生 WebSocket，
// REST 仍用 UnityWebRequest（浏览器 fetch/XHR，后端已启用 CORS）。
//
// 与桌面端 BackendGateway.cs 并行存在，用平台条件编译选择其一：
//   UNITY_WEBGL && !UNITY_EDITOR  → 本文件 + BackendBootstrapWebGL
//   其它平台                      → BackendGateway + BackendBootstrap
// 玩法主体、未改美术资源、场景与引用关系均不受影响。
// -----------------------------------------------------------------------------
using System;
using System.Collections;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Networking;

namespace Backend.Runtime
{
    /// <summary>浏览器 WebSocket 的原生声明；非 WebGL 平台提供空实现以便编译期检查。</summary>
    internal static class WebGLWebSocket
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] public static extern void WS_Connect(string url, string target);
        [DllImport("__Internal")] public static extern int  WS_Send(string text);
        [DllImport("__Internal")] public static extern void WS_Close();
        [DllImport("__Internal")] public static extern int  WS_State();
        [DllImport("__Internal")] public static extern int  WS_IsSecurePage();
        [DllImport("__Internal")] public static extern void WS_SetEventTarget(string name, string method);
        [DllImport("__Internal")] public static extern void WS_SetSecureMode(int on);
#else
        public static void WS_Connect(string url, string target)
        { Debug.LogWarning("[Backend] WS_Connect 仅在 WebGL 构建中生效: " + url); }
        public static int  WS_Send(string text)  { return 0; }
        public static void WS_Close()            { }
        public static int  WS_State()            { return -1; }
        public static int  WS_IsSecurePage()     { return 0; }
        public static void WS_SetEventTarget(string name, string method) { }
        public static void WS_SetSecureMode(int on) { }
#endif
    }

    public class BackendGatewayWebGL : MonoBehaviour
    {
        public const string GameObjectName = "BackendGatewayWebGL";

        public static BackendGatewayWebGL Instance { get; private set; }

        [Tooltip("由承载页 ConfigureFromWeb 注入；留空时用默认本地地址")]
        public BackendConfig Config;

        public string Token { get; private set; }
        public string UserId { get; private set; }
        public string Region { get; private set; }
        public string ManifestVersion { get; private set; }
        public bool Ready { get; private set; }
        public string Channel { get; private set; }
        public string RoomId { get; private set; }

        /// <summary>(昵称, 文本) 聊天消息，供既有 ChatGui 桥接使用，不修改原类。</summary>
        public event Action<string, string> OnChatMessage;
        /// <summary>房间状态/事件的原始 JSON。</summary>
        public event Action<string> OnRoomMessage;
        /// <summary>连接状态与错误文本，供承载页 HUD 显示。</summary>
        public event Action<string> OnStatus;
        /// <summary>资源清单（pathId → url + sha256），对应「后续连服务器的资源」。</summary>
        public event Action<List<RemoteAssetEntry>> OnAssetManifest;

        readonly List<RemoteAssetEntry> _assets = new List<RemoteAssetEntry>();
        float _lastPing;
        int _wsKind;        // 0=chat 1=room
        string _regionWsUrl; // GET /v1/regions 下发，形如 wss://host/v1/ws

        void Awake()
        {
            Instance = this;
            if (Config == null) Config = ScriptableObject.CreateInstance<BackendConfig>();
            WebGLWebSocket.WS_SetEventTarget(GameObjectName, "OnWsEvent");
        }

        void Update()
        {
            // 心跳：WebGL 单线程，用主线程计时，不启用 Thread/Task
            if (Ready && WebGLWebSocket.WS_State() == 1 &&
                Time.realtimeSinceStartup - _lastPing > Config.heartbeatSeconds)
            {
                _lastPing = Time.realtimeSinceStartup;
                SendRaw("{\"type\":\"ping\",\"ts\":" + DateTimeOffset.UtcNow.ToUnixTimeSeconds() + "}");
            }
        }

        void OnDestroy()
        {
            WebGLWebSocket.WS_Close();
            if (Instance == this) Instance = null;
        }

        // ------------------------------------------------------------ 配置注入
        /// <summary>由 HTML 承载页在 createUnityInstance 完成后调用。</summary>
        public void ConfigureFromWeb(string json)
        {
            var d = SimpleJson.AsObject(SimpleJson.Parse(json ?? ""));
            if (d == null) return;
            if (Config == null) Config = ScriptableObject.CreateInstance<BackendConfig>();
            string b = SimpleJson.Str(d, "baseUrl", "");
            if (!string.IsNullOrEmpty(b)) Config.baseUrl = b;
            string w = SimpleJson.Str(d, "wsBaseUrl", "");
            if (!string.IsNullOrEmpty(w)) Config.wsBaseUrl = w;
            string r = SimpleJson.Str(d, "region", "");
            if (!string.IsNullOrEmpty(r)) { Config.region = r; Region = r; }
            string v = SimpleJson.Str(d, "clientVersion", "");
            if (!string.IsNullOrEmpty(v)) Config.clientVersion = v;
            string a = SimpleJson.Str(d, "appId", "");
            if (!string.IsNullOrEmpty(a)) Config.appId = a;
            if (d.ContainsKey("requireSecureTransport"))
                Config.requireSecureTransport = SimpleJson.Bool(d, "requireSecureTransport", true);
            if (d.ContainsKey("allowInsecureLocalDev"))
                Config.allowInsecureLocalDev = SimpleJson.Bool(d, "allowInsecureLocalDev", false);
            // 联机架构统一 WSS：无论承载页协议如何都升级到 HTTPS + WSS，
            // 仅当显式开启 allowInsecureLocalDev 时保留明文（本机调试）。
            if (Config.requireSecureTransport && !Config.allowInsecureLocalDev)
            {
                Config.baseUrl = Config.baseUrl.Replace("http://", "https://");
                Config.wsBaseUrl = Config.wsBaseUrl.Replace("ws://", "wss://");
            }
            WebGLWebSocket.WS_SetSecureMode(
                Config.requireSecureTransport && !Config.allowInsecureLocalDev ? 1 : 0);
            Status("configured (WSS): " + Config.baseUrl + " / " + Config.wsBaseUrl);
        }

        /// <summary>启动握手：health → guest → config → regions → assets/manifest。</summary>
        public void Initialize()
        {
            StartCoroutine(CoInitialize());
        }

        IEnumerator CoInitialize()
        {
            Status("connecting");
            yield return CoHttp("/v1/health", "GET", null, resp =>
            {
                if (resp != null) Status("health ok");
            });

            var auth = new Dictionary<string, object>
            {
                { "deviceId", SystemInfo.deviceUniqueIdentifier },
                { "nickname", "玩家" },
                { "clientVersion", Config.clientVersion }
            };
            yield return CoHttp("/v1/auth/guest", "POST", SimpleJson.Serialize(auth), resp =>
            {
                var d = SimpleJson.AsObject(SimpleJson.Data(resp));
                if (d == null) return;
                Token = SimpleJson.Str(d, "token", "");
                UserId = SimpleJson.Str(d, "userId", "");
            });
            if (string.IsNullOrEmpty(Token)) { Status("auth failed"); yield break; }

            yield return CoHttp("/v1/config", "GET", null, resp => Config.ApplyRemote(SimpleJson.Data(resp)));
            yield return CoHttp("/v1/regions", "GET", null, resp =>
            {
                var arr = SimpleJson.AsArray(SimpleJson.Data(resp));
                if (arr == null || arr.Count == 0) return;
                // 「多云」候选 A：按 regions 下发选择区域与 wsUrl
                var first = SimpleJson.AsObject(arr[0]);
                string id = SimpleJson.Str(first, "id", "");
                string ws = SimpleJson.Str(first, "wsUrl", "");
                if (!string.IsNullOrEmpty(id)) { Region = id; Config.region = id; }
                if (Config.requireSecureTransport && !Config.allowInsecureLocalDev)
                    ws = ws.Replace("ws://", "wss://");
                if (!string.IsNullOrEmpty(ws)) _regionWsUrl = ws;
            });
            if (Config.enableRemoteAssets)
                yield return CoHttp(Config.assetManifestPath + "?clientVersion=" +
                                    Config.clientVersion, "GET", null, OnManifestResponse);

            Ready = true;
            Status("ready");
        }

        void OnManifestResponse(object resp)
        {
            var d = SimpleJson.AsObject(SimpleJson.Data(resp));
            if (d == null) return;
            ManifestVersion = SimpleJson.Str(d, "manifestVersion", "");
            var arr = SimpleJson.AsArray(d.ContainsKey("entries") ? d["entries"]
                        : (d.ContainsKey("items") ? d["items"] : null));
            _assets.Clear();
            if (arr != null)
            {
                foreach (var it in arr)
                {
                    var o = SimpleJson.AsObject(it);
                    if (o == null) continue;
                    _assets.Add(new RemoteAssetEntry
                    {
                        Id = SimpleJson.Str(o, "id", ""),
                        PathId = SimpleJson.Int(o, "pathId", 0),
                        Type = SimpleJson.Str(o, "type", ""),
                        OriginalName = SimpleJson.Str(o, "originalName", ""),
                        Url = SimpleJson.Str(o, "url", ""),
                        Sha256 = SimpleJson.Str(o, "sha256", ""),
                        Size = SimpleJson.Long(o, "size", 0),
                        Width = SimpleJson.Int(o, "width", 0),
                        Height = SimpleJson.Int(o, "height", 0),
                        Format = SimpleJson.Str(o, "format", ""),
                        Scope = SimpleJson.Str(o, "scope", ""),
                        Optional = SimpleJson.Bool(o, "optional", false)
                    });
                }
            }
            OnAssetManifest?.Invoke(_assets);
        }

        // ------------------------------------------------------------ REST
        IEnumerator CoHttp(string path, string method, string body, Action<object> cb)
        {
            var req = method == "POST"
                ? new UnityWebRequest(Config.Http(path), "POST")
                : UnityWebRequest.Get(Config.Http(path));
            if (body != null)
            {
                req.uploadHandler = new UploadHandlerRaw(System.Text.Encoding.UTF8.GetBytes(body));
                req.SetRequestHeader("Content-Type", "application/json");
            }
            req.downloadHandler = new DownloadHandlerBuffer();
            if (!string.IsNullOrEmpty(Token)) req.SetRequestHeader("Authorization", "Bearer " + Token);
            req.timeout = Config.requestTimeoutSeconds;
            yield return req.SendWebRequest();
            object parsed = null;
            if (req.error == null && req.downloadHandler != null &&
                !string.IsNullOrEmpty(req.downloadHandler.text))
                parsed = SimpleJson.Parse(req.downloadHandler.text);
            else if (req.error != null)
                Status("http " + req.responseCode + ": " + req.error);
            cb?.Invoke(parsed);
            req.Dispose();
        }

        /// <summary>下载远端资源字节，交给业务侧按 pathId 覆盖（保持尺寸/格式/pivot/引用）。</summary>
        public void FetchRemoteAsset(RemoteAssetEntry e, Action<byte[]> cb)
        {
            StartCoroutine(CoFetchAsset(e, cb));
        }

        IEnumerator CoFetchAsset(RemoteAssetEntry e, Action<byte[]> cb)
        {
            var req = UnityWebRequest.Get(Config.Http(e.Url));
            req.downloadHandler = new DownloadHandlerBuffer();
            req.timeout = Config.requestTimeoutSeconds;
            yield return req.SendWebRequest();
            byte[] data = req.downloadHandler != null ? req.downloadHandler.data : null;
            if (req.error == null) cb?.Invoke(data);
            else Status("asset fail: " + e.Id + " " + req.error);
            req.Dispose();
        }

        // ------------------------------------------------------------ WebSocket
        // regions 下发的 wsUrl 已含 /v1/ws 前缀，默认配置则需拼完整路径。
        string WsUrl(string leaf)
        {
            string b = string.IsNullOrEmpty(_regionWsUrl) ? "" : _regionWsUrl.TrimEnd('/');
            return b.Length > 0 ? b + "/" + leaf : Config.Ws("/v1/ws/" + leaf);
        }

        public void ConnectChat(string channel)
        {
            Channel = string.IsNullOrEmpty(channel) ? "world" : channel;
            _wsKind = 0;
            var url = WsUrl("chat") + "?token=" + Token + "&channel=" + Channel;
            WebGLWebSocket.WS_Connect(url, GameObjectName);
            Status("chat connecting");
        }

        public void ConnectRoom(string roomId)
        {
            RoomId = roomId;
            _wsKind = 1;
            var url = WsUrl("room") + "?token=" + Token + "&room=" + roomId;
            WebGLWebSocket.WS_Connect(url, GameObjectName);
            Status("room connecting");
        }

        public void SendChat(string text)
        {
            var d = new Dictionary<string, object>
            {
                { "type", "message" }, { "channel", Channel },
                { "text", text ?? "" }, { "clientMsgId", Guid.NewGuid().ToString("N") }
            };
            SendRaw(SimpleJson.Serialize(d));
        }

        public void RequestHistory(string channel, int limit)
        {
            var d = new Dictionary<string, object>
            {
                { "type", "history" }, { "channel", channel ?? Channel }, { "limit", limit }
            };
            SendRaw(SimpleJson.Serialize(d));
        }

        public void SendState(string json)
        {
            SendRaw("{\"type\":\"state\",\"payload\":" + (json ?? "{}") + "}");
        }

        public void SendRaw(string text)
        {
            if (WebGLWebSocket.WS_Send(text) == 0) Status("ws not connected");
        }

        public void DisconnectWs()
        {
            WebGLWebSocket.WS_Close();
            Status("ws closed");
        }

        /// <summary>jslib 事件入口（由 window.unityInstance.SendMessage 调用）。</summary>
        public void OnWsEvent(string json)
        {
            var ev = SimpleJson.AsObject(SimpleJson.Parse(json ?? ""));
            if (ev == null) return;
            string t = SimpleJson.Str(ev, "t", "");
            switch (t)
            {
                case "open":
                    Status(_wsKind == 0 ? "chat connected" : "room connected");
                    _lastPing = Time.realtimeSinceStartup;
                    break;
                case "error":
                    Status("ws error: " + SimpleJson.Str(ev, "msg", ""));
                    break;
                case "close":
                    Status("ws closed " + SimpleJson.Int(ev, "code", 0));
                    break;
                case "message":
                    OnWsMessage(SimpleJson.Str(ev, "data", ""));
                    break;
            }
        }

        void OnWsMessage(string raw)
        {
            var m = SimpleJson.AsObject(SimpleJson.Parse(raw));
            if (m == null) return;
            string type = SimpleJson.Str(m, "type", "");
            if (_wsKind == 1)
            {
                if (type != "pong") OnRoomMessage?.Invoke(raw);
                return;
            }
            switch (type)
            {
                case "message":
                    OnChatMessage?.Invoke(SimpleJson.Str(m, "nickname", ""),
                                          SimpleJson.Str(m, "text", ""));
                    break;
                case "history":
                    var items = SimpleJson.AsArray(m.ContainsKey("items") ? m["items"] : null);
                    if (items == null) break;
                    foreach (var it in items)
                        OnChatMessage?.Invoke(SimpleJson.Str(it, "nickname", ""),
                                              SimpleJson.Str(it, "text", ""));
                    break;
                case "error":
                    Status("chat error: " + SimpleJson.Str(m, "message", ""));
                    break;
            }
        }

        void Status(string s)
        {
            OnStatus?.Invoke(s);
            Debug.Log("[Backend/WebGL] " + s);
        }

        // ------------------------------------------------------------ 便捷入口
        public void CreateRoom(string name, int maxPlayers, Action<string> cb)
        {
            var d = new Dictionary<string, object>
            {
                { "name", name ?? "" }, { "maxPlayers", maxPlayers }, { "region", Region }
            };
            StartCoroutine(CoHttp("/v1/rooms", "POST", SimpleJson.Serialize(d), resp =>
            {
                var r = SimpleJson.AsObject(SimpleJson.Data(resp));
                if (r != null) cb?.Invoke(SimpleJson.Str(r, "id", ""));
            }));
        }

        public void QuickMatch(Action<string> cb)
        {
            StartCoroutine(CoHttp("/v1/matchmaking/random", "POST", "{}", resp =>
            {
                var r = SimpleJson.AsObject(SimpleJson.Data(resp));
                if (r == null) return;
                string id = SimpleJson.Str(r, "roomId", "");
                if (string.IsNullOrEmpty(id)) id = SimpleJson.Str(r, "id", "");
                cb?.Invoke(id);
            }));
        }
    }
}
