// -----------------------------------------------------------------------------
// MatchService.cs — 房间 / 匹配 / 联机状态同步（REST + WS /v1/ws/room）
// 服务端仅转发，不做权威判定，保证玩法主体不变。
// -----------------------------------------------------------------------------
using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Backend.Runtime
{
    public class MatchService : IMatchService
    {
        readonly BackendGateway _gw;
        BackendGateway.WsConnection _ws;

        public string CurrentRoomId { get; private set; }
        public string HostId { get; private set; }
        public event Action<object> OnRoomMessage;

        public MatchService(BackendGateway gw) { _gw = gw; }

        static RoomInfo ToRoom(object o)
        {
            var r = new RoomInfo
            {
                Id = SimpleJson.Str(o, "id"),
                Name = SimpleJson.Str(o, "name"),
                Region = SimpleJson.Str(o, "region"),
                HostId = SimpleJson.Str(o, "hostId"),
                MaxPlayers = SimpleJson.Int(o, "maxPlayers", 8),
                IsPrivate = SimpleJson.Bool(o, "isPrivate"),
                WorldSeed = SimpleJson.Long(o, "worldSeed"),
                Members = new List<string>()
            };
            var ms = SimpleJson.AsArray(SimpleJson.AsObject(o) != null && SimpleJson.AsObject(o).ContainsKey("members")
                ? SimpleJson.AsObject(o)["members"] : null);
            if (ms != null)
                foreach (var m in ms) r.Members.Add(SimpleJson.Str(m, "userId"));
            return r;
        }

        public void RefreshRooms(Action<List<RoomInfo>> cb)
        {
            _gw.StartCoroutine(CoRefresh(cb));
        }

        IEnumerator CoRefresh(Action<List<RoomInfo>> cb)
        {
            object resp = null;
            yield return _gw.Get("/v1/rooms?region=" + _gw.Config.region, true, r => resp = r);
            var list = new List<RoomInfo>();
            var items = SimpleJson.AsArray(SimpleJson.AsObject(SimpleJson.Data(resp)) != null &&
                SimpleJson.AsObject(SimpleJson.Data(resp)).ContainsKey("items")
                ? SimpleJson.AsObject(SimpleJson.Data(resp))["items"] : null);
            if (items != null)
                foreach (var it in items) list.Add(ToRoom(it));
            cb?.Invoke(list);
        }

        public void CreateRoom(string name, int maxPlayers, bool isPrivate, string password, Action<RoomInfo> cb)
        {
            var body = new Dictionary<string, object>
            {
                { "name", name }, { "region", _gw.Config.region },
                { "maxPlayers", maxPlayers }, { "isPrivate", isPrivate },
                { "version", _gw.Config.clientVersion }
            };
            if (!string.IsNullOrEmpty(password)) body["password"] = password;
            _gw.StartCoroutine(CoCreate(body, cb));
        }

        IEnumerator CoCreate(Dictionary<string, object> body, Action<RoomInfo> cb)
        {
            object resp = null;
            yield return _gw.Post("/v1/rooms", body, true, r => resp = r);
            var d = SimpleJson.Data(resp);
            var room = ToRoom(d);
            if (!string.IsNullOrEmpty(room.Id)) OpenSocket(room.Id);
            cb?.Invoke(room);
        }

        public void JoinRoom(string roomId, string password, Action<RoomInfo> cb)
        {
            var body = new Dictionary<string, object>();
            if (!string.IsNullOrEmpty(password)) body["password"] = password;
            _gw.StartCoroutine(CoJoin(roomId, body, cb));
        }

        IEnumerator CoJoin(string roomId, Dictionary<string, object> body, Action<RoomInfo> cb)
        {
            object resp = null;
            yield return _gw.Post("/v1/rooms/" + roomId + "/join", body, true, r => resp = r);
            var d = SimpleJson.Data(resp);
            if (d == null || !string.IsNullOrEmpty(SimpleJson.ErrorCode(resp)))
            {
                Debug.LogWarning("[Backend] 加入房间失败: " + SimpleJson.ErrorCode(resp));
                cb?.Invoke(default(RoomInfo));
                yield break;
            }
            var room = ToRoom(d);
            room.Id = SimpleJson.Str(d, "roomId", roomId);
            room.HostId = SimpleJson.Str(d, "hostId");
            OpenSocket(room.Id);
            cb?.Invoke(room);
        }

        void OpenSocket(string roomId)
        {
            if (!_gw.Config.enableMultiplayer) return;
            if (_ws != null) _ws.Close();
            CurrentRoomId = roomId;
            _ws = _gw.OpenSocket("/v1/ws/room?room=" + roomId, Handle);
        }

        void Handle(object msg)
        {
            string t = SimpleJson.Str(msg, "type", "");
            if (t == "welcome") HostId = SimpleJson.Str(msg, "hostId");
            else if (t == "host") HostId = SimpleJson.Str(msg, "hostId");
            OnRoomMessage?.Invoke(msg);
        }

        public void LeaveRoom(Action<bool> cb)
        {
            string rid = CurrentRoomId;
            if (string.IsNullOrEmpty(rid)) { cb?.Invoke(true); return; }
            _gw.StartCoroutine(CoLeave(rid, cb));
        }

        IEnumerator CoLeave(string rid, Action<bool> cb)
        {
            object resp = null;
            yield return _gw.Delete("/v1/rooms/" + rid + "/leave", true, r => resp = r);
            if (_ws != null) { _ws.Close(); _ws = null; }
            CurrentRoomId = null;
            HostId = null;
            cb?.Invoke(resp != null);
        }

        public void QuickMatch(Action<RoomInfo> cb)
        {
            _gw.StartCoroutine(CoQuickMatch(cb));
        }

        IEnumerator CoQuickMatch(Action<RoomInfo> cb)
        {
            object resp = null;
            yield return _gw.Post("/v1/matchmaking/random", new Dictionary<string, object>(), true, r => resp = r);
            var d = SimpleJson.Data(resp);
            if (d != null && SimpleJson.Bool(d, "matched"))
            {
                string rid = SimpleJson.Str(d, "roomId");
                OpenSocket(rid);
                cb?.Invoke(new RoomInfo { Id = rid, HostId = SimpleJson.Str(d, "hostId") });
            }
            else cb?.Invoke(default(RoomInfo));
        }

        public void SendState(object payload)
        {
            if (_ws == null) return;
            var d = SimpleJson.AsObject(payload) ?? new Dictionary<string, object>();
            d["type"] = "state";
            _ws.Send(d);
        }

        public void SendEvent(string eventId, object payload)
        {
            if (_ws == null) return;
            _ws.Send(new Dictionary<string, object>
            {
                { "type", "event" }, { "eventId", eventId }, { "payload", payload }
            });
        }

        public void SendSnapshot(string saveId, object data)
        {
            if (_ws == null) return;
            _ws.Send(new Dictionary<string, object>
            {
                { "type", "snapshot" }, { "saveId", saveId }, { "data", data }
            });
        }

        public void Disconnect()
        {
            if (_ws != null) { _ws.Close(); _ws = null; }
            CurrentRoomId = null;
        }
    }
}
