// -----------------------------------------------------------------------------
// BackendBootstrap.cs — 唯一挂载点
// 在 LOGO / Title 场景挂一个空 GameObject 并添加本组件，配置 BackendConfig 即可。
// 原有 NetManager / ChatGui / GameManager 等类不修改：这里只做事件桥接与开关。
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Backend.Runtime
{
    public class BackendBootstrap : MonoBehaviour
    {
        [Tooltip("后端配置资产；留空则使用默认本地地址")]
        public BackendConfig config;

        [Header("启动行为")]
        public bool connectChatOnStart = true;
        public string defaultChannel = "world";
        public bool applyRemoteAssetsOnStart = true;

        [Header("可选：与既有 UI 的桥接（不修改原类，仅转发事件）")]
        public UnityEngine.Events.UnityEvent onChatConnected;
        public UnityEngine.Events.UnityEvent onBackendFallback;

        public BackendGateway Gateway { get { return BackendGateway.Instance; } }

        void Start()
        {
            var go = new GameObject("BackendGateway");
            var gw = go.AddComponent<BackendGateway>();
            gw.Config = config != null ? config : ScriptableObject.CreateInstance<BackendConfig>();
            gw.Initialize(gw.Config, ready =>
            {
                if (!ready)
                {
                    onBackendFallback?.Invoke();
                    return;
                }
                if (connectChatOnStart && gw.Chat != null)
                {
                    gw.Chat.OnMessage += OnChatMessage;
                    gw.Chat.Connect(defaultChannel);
                    onChatConnected?.Invoke();
                }
                if (applyRemoteAssetsOnStart && gw.RemoteAssets != null)
                {
                    gw.RemoteAssets.OnAssetReady += OnRemoteAsset;
                    gw.RemoteAssets.ApplyAll((ok, total) =>
                        Debug.Log("[Backend] 远端资源应用完成 " + ok + "/" + total));
                }
            });
        }

        /// <summary>把聊天消息转发给既有 ChatGui / 聊天面板（示例桥接点）。</summary>
        void OnChatMessage(ChatMessage m)
        {
            // 只做转发，不修改原有 UI 实现。业务侧可在此调用已有聊天面板的 Append 方法。
            Debug.Log("[Chat] " + m.Channel + " | " + m.Nickname + ": " + m.Text);
        }

        /// <summary>按 pathId 覆盖运行时资源（示例桥接点）。</summary>
        void OnRemoteAsset(RemoteAssetEntry e, byte[] data)
        {
            // 业务侧在此按 e.PathId 把 data 解码为 Texture2D/Sprite 并替换运行时引用。
            // 注意：必须保持尺寸、格式、pivot、border、图集与 PPtr 引用不变（见《改造方案》§3.2）。
            Debug.Log("[Asset] ready pathId=" + e.PathId + " name=" + e.OriginalName + " bytes=" + data.Length);
        }

        void OnDestroy()
        {
            var gw = BackendGateway.Instance;
            if (gw == null) return;
            if (gw.Chat != null) { gw.Chat.OnMessage -= OnChatMessage; gw.Chat.Disconnect(); }
            if (gw.RemoteAssets != null) gw.RemoteAssets.OnAssetReady -= OnRemoteAsset;
            if (gw.Match != null) gw.Match.Disconnect();
        }

        // --------------------------------------------------------------- 便捷入口
        public void SendChat(string text)
        {
            if (Gateway != null && Gateway.Chat != null) Gateway.Chat.Send(defaultChannel, text);
        }

        public void JoinRoom(string roomId, string password = "")
        {
            if (Gateway != null && Gateway.Match != null)
                Gateway.Match.JoinRoom(roomId, password, r => Debug.Log("[Backend] 加入房间 " + r.Id));
        }

        public void RefreshRooms(Action<List<RoomInfo>> cb)
        {
            if (Gateway != null && Gateway.Match != null) Gateway.Match.RefreshRooms(cb);
            else cb?.Invoke(new List<RoomInfo>());
        }
    }
}
