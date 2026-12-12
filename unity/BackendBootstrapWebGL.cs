// -----------------------------------------------------------------------------
// BackendBootstrapWebGL.cs — 网页形态唯一挂载点
//
// 在 LOGO / Title 场景挂一个空 GameObject 并添加本组件即可。
// HTML 承载页在 createUnityInstance 完成后调用：
//   unityInstance.SendMessage("BackendGatewayWebGL", "ConfigureFromWeb", JSON.stringify(cfg));
//   unityInstance.SendMessage("BackendBootstrapWebGL", "InitializeBackend", "");
//
// 原有 NetManager / ChatGui / GameManager 等 249 个玩法类不修改：
// 这里只做事件桥接与开关，符合「主体与玩法保持原样」。
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Backend.Runtime
{
    public class BackendBootstrapWebGL : MonoBehaviour
    {
        public const string GameObjectName = "BackendBootstrapWebGL";

        [Tooltip("可选：工程内配置资产；留空则由网页注入或默认本地地址")]
        public BackendConfig config;

        [Header("启动行为")]
        public bool autoInitialize = false;
        public bool connectChatOnStart = true;
        public string defaultChannel = "world";
        public bool applyRemoteAssetsOnStart = true;

        [Header("可选：与既有 UI 的桥接（不修改原类，仅转发事件）")]
        public UnityEngine.Events.UnityEvent onChatConnected;
        public UnityEngine.Events.UnityEvent onBackendFallback;

        public BackendGatewayWebGL Gateway { get { return BackendGatewayWebGL.Instance; } }

        void Awake()
        {
            if (BackendGatewayWebGL.Instance != null) return;
            var go = new GameObject(BackendGatewayWebGL.GameObjectName);
            var gw = go.AddComponent<BackendGatewayWebGL>();
            if (config != null) gw.Config = config;
        }

        void Start()
        {
            var gw = Gateway;
            if (gw == null) return;
            gw.OnStatus += OnStatus;
            gw.OnChatMessage += OnChatMessage;
            gw.OnRoomMessage += OnRoomMessage;
            gw.OnAssetManifest += OnAssetManifest;
            if (autoInitialize) InitializeBackend();
        }

        // ------------------------------------------------------------ 网页注入入口
        /// <summary>承载页传入的配置 JSON（baseUrl / wsBaseUrl / region / clientVersion / appId）。</summary>
        public void ConfigureFromWeb(string json)
        {
            if (Gateway != null) Gateway.ConfigureFromWeb(json);
        }

        /// <summary>启动握手与资源清单拉取；网页可显式调用以控制时机。</summary>
        public void InitializeBackend()
        {
            var gw = Gateway;
            if (gw == null) return;
            gw.Initialize();
            if (connectChatOnStart)
                StartCoroutine(WaitReadyThen(() => gw.ConnectChat(defaultChannel)));
        }

        System.Collections.IEnumerator WaitReadyThen(Action a)
        {
            var gw = Gateway;
            float t0 = Time.realtimeSinceStartup;
            while (gw != null && !gw.Ready && Time.realtimeSinceStartup - t0 < 20f)
                yield return null;
            if (gw != null && gw.Ready) a?.Invoke();
            else onBackendFallback?.Invoke();
        }

        // ------------------------------------------------------------ 事件桥接
        void OnStatus(string s)
        {
            // 承载页 HUD 或既有状态栏可在此同步，不改原类
            Debug.Log("[Backend/WebGL] status: " + s);
        }

        void OnChatMessage(string nickname, string text)
        {
            // 转发给既有 ChatGui / 聊天面板的 Append 方法（示例桥接点）
            Debug.Log("[Chat] " + nickname + ": " + text);
        }

        void OnRoomMessage(string json)
        {
            // 转发给既有 NetManager / NetWorldManager 的状态同步入口（示例桥接点）
            Debug.Log("[Room] " + json);
        }

        void OnAssetManifest(List<RemoteAssetEntry> entries)
        {
            if (!applyRemoteAssetsOnStart || Gateway == null) return;
            foreach (var e in entries)
            {
                if (e.Optional || string.IsNullOrEmpty(e.Url)) continue;
                var item = e;
                Gateway.FetchRemoteAsset(item, bytes => OnRemoteAsset(item, bytes));
            }
        }

        /// <summary>按 pathId 覆盖运行时资源（示例桥接点）。
        /// 必须保持尺寸、格式、pivot、border、图集与 PPtr 引用不变（见《改造方案》§3.2）。</summary>
        void OnRemoteAsset(RemoteAssetEntry e, byte[] data)
        {
            Debug.Log("[Asset] ready pathId=" + e.PathId + " name=" + e.OriginalName +
                      " bytes=" + (data != null ? data.Length : 0));
        }

        void OnDestroy()
        {
            var gw = Gateway;
            if (gw == null) return;
            gw.OnStatus -= OnStatus;
            gw.OnChatMessage -= OnChatMessage;
            gw.OnRoomMessage -= OnRoomMessage;
            gw.OnAssetManifest -= OnAssetManifest;
            gw.DisconnectWs();
        }

        // ------------------------------------------------------------ 便捷入口（JS/UI 可调用）
        public void SendChat(string text)
        {
            if (Gateway != null) Gateway.SendChat(text);
        }

        public void RequestHistory(int limit)
        {
            if (Gateway != null) Gateway.RequestHistory(defaultChannel, limit);
        }

        public void JoinRoom(string roomId)
        {
            if (Gateway != null) Gateway.ConnectRoom(roomId);
        }

        public void CreateAndJoin(string name)
        {
            if (Gateway == null) return;
            Gateway.CreateRoom(name, 8, id => { if (!string.IsNullOrEmpty(id)) Gateway.ConnectRoom(id); });
        }

        public void QuickMatch()
        {
            if (Gateway == null) return;
            Gateway.QuickMatch(id => { if (!string.IsNullOrEmpty(id)) Gateway.ConnectRoom(id); });
        }

        public void SendState(string json)
        {
            if (Gateway != null) Gateway.SendState(json);
        }
    }
}
