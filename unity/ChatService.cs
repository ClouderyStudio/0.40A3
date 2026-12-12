// -----------------------------------------------------------------------------
// ChatService.cs — 聊天室接口实现（WS /v1/ws/chat）
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using UnityEngine;

namespace Backend.Runtime
{
    public class ChatService : IChatService
    {
        readonly BackendGateway _gw;
        BackendGateway.WsConnection _ws;
        string _channel = "world";
        int _msgSeq;

        public bool Connected { get { return _ws != null && _ws.Connected; } }
        public event Action<ChatMessage> OnMessage;
        public event Action<string, int> OnPresence;

        public ChatService(BackendGateway gw) { _gw = gw; }

        public void Connect(string channel)
        {
            if (!_gw.Config.enableChat) return;
            _channel = string.IsNullOrEmpty(channel) ? "world" : channel;
            _ws = _gw.OpenSocket("/v1/ws/chat?channel=" + _channel, Handle);
        }

        void Handle(object msg)
        {
            string t = SimpleJson.Str(msg, "type", "");
            switch (t)
            {
                case "welcome":
                    Debug.Log("[Backend] 聊天室已连接 userId=" + SimpleJson.Str(msg, "userId"));
                    break;
                case "message":
                    var m = new ChatMessage
                    {
                        Id = SimpleJson.Str(msg, "id"),
                        Channel = SimpleJson.Str(msg, "channel", _channel),
                        From = SimpleJson.Str(msg, "from"),
                        Nickname = SimpleJson.Str(msg, "nickname"),
                        Text = SimpleJson.Str(msg, "text"),
                        Ts = SimpleJson.Long(msg, "ts")
                    };
                    OnMessage?.Invoke(m);
                    break;
                case "presence":
                    OnPresence?.Invoke(SimpleJson.Str(msg, "channel", _channel), SimpleJson.Int(msg, "online"));
                    break;
                case "history":
                    var d = SimpleJson.AsObject(msg);
                    var items = SimpleJson.AsArray(d != null && d.ContainsKey("items") ? d["items"] : null);
                    if (items == null) break;
                    foreach (var it in items)
                    {
                        OnMessage?.Invoke(new ChatMessage
                        {
                            Id = SimpleJson.Str(it, "id"),
                            Channel = SimpleJson.Str(it, "channel", _channel),
                            From = SimpleJson.Str(it, "from"),
                            Nickname = SimpleJson.Str(it, "nickname"),
                            Text = SimpleJson.Str(it, "text"),
                            Ts = SimpleJson.Long(it, "ts")
                        });
                    }
                    break;
                case "error":
                    Debug.LogWarning("[Backend] chat error: " + SimpleJson.Str(msg, "code") + " " + SimpleJson.Str(msg, "message"));
                    break;
            }
        }

        public void Subscribe(string channel)
        {
            if (_ws == null) { Connect(channel); return; }
            _channel = channel;
            _ws.Send(new Dictionary<string, object> { { "type", "subscribe" }, { "channel", channel } });
        }

        public void Unsubscribe(string channel)
        {
            if (_ws == null) return;
            _ws.Send(new Dictionary<string, object> { { "type", "unsubscribe" }, { "channel", channel } });
        }

        public void Send(string channel, string text)
        {
            if (_ws == null || string.IsNullOrEmpty(text)) return;
            _ws.Send(new Dictionary<string, object>
            {
                { "type", "message" },
                { "channel", string.IsNullOrEmpty(channel) ? _channel : channel },
                { "text", text },
                { "clientMsgId", _gw.UserId + "-" + (++_msgSeq) }
            });
        }

        public void RequestHistory(string channel, int limit)
        {
            if (_ws == null) return;
            _ws.Send(new Dictionary<string, object>
            {
                { "type", "history" }, { "channel", channel }, { "limit", limit }
            });
        }

        public void Disconnect()
        {
            if (_ws != null) { _ws.Close(); _ws = null; }
        }
    }
}
