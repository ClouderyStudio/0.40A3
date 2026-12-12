// -----------------------------------------------------------------------------
// BackendConfig.cs — 后端配置注入（不硬编码服务器地址）
// 用法：创建 ScriptableObject 资产，或用 BackendConfig.FromJson 覆盖。
// -----------------------------------------------------------------------------
using System;
using UnityEngine;

namespace Backend.Runtime
{
    [CreateAssetMenu(fileName = "BackendConfig", menuName = "Backend/Config", order = 0)]
    public class BackendConfig : ScriptableObject
    {
        [Header("服务地址（可后续更换服务器）· 联机统一 WSS")]
        public string baseUrl = "https://127.0.0.1:8000";
        public string wsBaseUrl = "wss://127.0.0.1:8000";

        [Header("传输安全（默认强制 HTTPS + WSS）")]
        [Tooltip("开启后，任何 http:// / ws:// 地址都会被升级为 https:// / wss://")]
        public bool requireSecureTransport = true;
        [Tooltip("仅本机调试时置 true，允许明文；发布版本必须保持 false")]
        public bool allowInsecureLocalDev = false;

        [Header("应用与区域")]
        public string appId = "";
        public string region = "cn-east";
        public string clientVersion = "0.40A3";

        [Header("功能开关（灰度 / 回退到原有 Photon）")]
        public bool useSelfHostedBackend = false;
        public bool enableChat = true;
        public bool enableMultiplayer = true;
        public bool enableRemoteAssets = true;

        [Header("资源清单")]
        public string assetManifestPath = "/v1/assets/manifest";
        public bool fallbackToBundledAssets = true;

        [Header("网络参数")]
        [Range(1, 30)] public int heartbeatSeconds = 15;
        [Range(1, 60)] public int requestTimeoutSeconds = 10;
        [Range(0, 10)] public int maxRetries = 3;

        /// <summary>统一把明文地址升级为安全协议，保证联机架构为 WSS。</summary>
        string Secure(string url, bool isWs)
        {
            if (!requireSecureTransport || allowInsecureLocalDev) return url;
            return isWs ? url.Replace("ws://", "wss://")
                        : url.Replace("http://", "https://");
        }

        public string Http(string path)
        {
            if (string.IsNullOrEmpty(path)) return Secure(baseUrl, false);
            if (path.StartsWith("http://") || path.StartsWith("https://"))
                return Secure(path, false);
            return Secure(baseUrl.TrimEnd('/') + (path.StartsWith("/") ? path : "/" + path), false);
        }

        public string Ws(string path)
        {
            if (path.StartsWith("ws://") || path.StartsWith("wss://"))
                return Secure(path, true);
            return Secure(wsBaseUrl.TrimEnd('/') + (path.StartsWith("/") ? path : "/" + path), true);
        }

        /// <summary>用远端下发的配置覆盖本地值（对应 GET /v1/config）。</summary>
        public void ApplyRemote(object data)
        {
            var d = SimpleJson.AsObject(data);
            if (d == null) return;
            string v = SimpleJson.Str(d, "minClientVersion", "");
            if (!string.IsNullOrEmpty(v)) clientVersion = v;
            string m = SimpleJson.Str(d, "assetManifestUrl", "");
            if (!string.IsNullOrEmpty(m)) assetManifestPath = m;
            object regions;
            if (d.TryGetValue("regions", out regions))
            {
                var list = SimpleJson.AsArray(regions);
                if (list != null && list.Count > 0)
                {
                    string r = SimpleJson.Str(list[0], "id", "");
                    if (!string.IsNullOrEmpty(r)) region = r;
                }
            }
            object feat;
            if (d.TryGetValue("features", out feat))
            {
                enableChat = SimpleJson.Bool(feat, "chat", enableChat);
                enableMultiplayer = SimpleJson.Bool(feat, "multiplayer", enableMultiplayer);
                enableRemoteAssets = SimpleJson.Bool(feat, "remoteAssets", enableRemoteAssets);
            }
        }
    }
}
