// -----------------------------------------------------------------------------
// IBackendServices.cs — 接口隔离：后续可从 Photon 平滑切换到自建后端
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;

namespace Backend.Runtime
{
    public struct ChatMessage
    {
        public string Id;
        public string Channel;
        public string From;
        public string Nickname;
        public string Text;
        public long Ts;
    }

    public struct RoomInfo
    {
        public string Id;
        public string Name;
        public string Region;
        public string HostId;
        public int MaxPlayers;
        public bool IsPrivate;
        public long WorldSeed;
        public List<string> Members;
    }

    public interface IChatService
    {
        bool Connected { get; }
        event Action<ChatMessage> OnMessage;
        event Action<string, int> OnPresence;
        void Connect(string channel);
        void Subscribe(string channel);
        void Unsubscribe(string channel);
        void Send(string channel, string text);
        void RequestHistory(string channel, int limit);
        void Disconnect();
    }

    public interface IMatchService
    {
        string CurrentRoomId { get; }
        string HostId { get; }
        event Action<object> OnRoomMessage;      // join / leave / host / state / event / snapshot
        void RefreshRooms(Action<List<RoomInfo>> cb);
        void CreateRoom(string name, int maxPlayers, bool isPrivate, string password, Action<RoomInfo> cb);
        void JoinRoom(string roomId, string password, Action<RoomInfo> cb);
        void LeaveRoom(Action<bool> cb);
        void QuickMatch(Action<RoomInfo> cb);
        void SendState(object payload);
        void SendEvent(string eventId, object payload);
        void SendSnapshot(string saveId, object data);
        void Disconnect();
    }

    public struct RemoteAssetEntry
    {
        public string Id;
        public int PathId;          // 对齐 inventory/美术资源清单.csv 的 path_id
        public string Type;
        public string OriginalName;
        public string Url;
        public string Sha256;
        public long Size;
        public int Width;
        public int Height;
        public string Format;
        public string Scope;
        public bool Optional;
    }

    public interface IRemoteAssetService
    {
        string ManifestVersion { get; }
        event Action<RemoteAssetEntry, byte[]> OnAssetReady;   // 主线程回调，按 pathId 覆盖
        void RefreshManifest(Action<List<RemoteAssetEntry>> cb);
        void ApplyAll(Action<int, int> onComplete);            // (成功数, 总数)
        void Report(string assetId, bool success, string sha256, long elapsedMs);
    }
}
