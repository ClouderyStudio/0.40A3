// -----------------------------------------------------------------------------
// BackendWebSocket.jslib — Unity WebGL 浏览器原生 WebSocket 桥接
// 放置路径：Assets/Plugins/WebGL/BackendWebSocket.jslib
// 原因：Unity WebGL/IL2CPP(WASM) 不支持 System.Net.Sockets / ClientWebSocket /
//       System.Threading。此插件把 socket 能力交给浏览器，再用 SendMessage 回传主线程。
// 对应：unity/BackendGatewayWebGL.cs 的 [DllImport("__Internal")] 声明
// -----------------------------------------------------------------------------
mergeInto(LibraryManager.library, {

  $WS_CTX: {
    socket: null,
    target: 'BackendGatewayWebGL',   // 接收 SendMessage 的 GameObject 名
    method: 'OnWsEvent',
    url: '',
    requireSecure: 1                // 联机架构统一 WSS，默认拒绝 ws:// 明文
  },

  // 连接。urlPtr 为 C# 侧字符串指针；targetPtr 可指定接收事件的 GameObject 名。
  WS_Connect__deps: ['$WS_CTX'],
  WS_Connect: function (urlPtr, targetPtr) {
    var ctx = WS_CTX;
    var url = UTF8ToString(urlPtr);
    if (targetPtr) {
      var t = UTF8ToString(targetPtr);
      if (t) ctx.target = t;
    }
    if (ctx.socket) {
      try { ctx.socket.close(); } catch (e) {}
      ctx.socket = null;
    }
    ctx.url = url;
    var notify = function (obj) {
      if (typeof window !== 'undefined' && window.unityInstance &&
          window.unityInstance.SendMessage) {
        window.unityInstance.SendMessage(ctx.target, ctx.method, JSON.stringify(obj));
      }
    };
    // WSS 强制：HTTPS 页面或 requireSecure 开启时，拒绝 ws:// 明文连接。
    if (ctx.requireSecure && (url.indexOf('ws://') === 0 ||
        (typeof location !== 'undefined' && location.protocol === 'https:' &&
         url.indexOf('wss://') !== 0))) {
      notify({ t: 'error', msg: 'WSS_REQUIRED: 明文 ws:// 已被联机架构拒绝' });
      return;
    }
    try {
      var ws = new WebSocket(url);
      ctx.socket = ws;
      ws.onopen = function () { notify({ t: 'open', url: url }); };
      ws.onmessage = function (e) {
        notify({ t: 'message', data: (typeof e.data === 'string') ? e.data : '' });
      };
      ws.onclose = function (e) {
        notify({ t: 'close', code: e.code || 0, reason: e.reason || '' });
      };
      ws.onerror = function () { notify({ t: 'error', msg: 'websocket error' }); };
    } catch (e) {
      notify({ t: 'error', msg: String(e) });
    }
  },

  // 发送 UTF-8 文本帧；返回 1 表示已发送，0 表示未连接。
  WS_Send__deps: ['$WS_CTX'],
  WS_Send: function (textPtr) {
    var ws = WS_CTX.socket;
    if (!ws || ws.readyState !== 1) return 0;
    try { ws.send(UTF8ToString(textPtr)); return 1; }
    catch (e) { return 0; }
  },

  WS_Close__deps: ['$WS_CTX'],
  WS_Close: function () {
    if (WS_CTX.socket) {
      try { WS_CTX.socket.close(); } catch (e) {}
      WS_CTX.socket = null;
    }
  },

  // 0=CONNECTING 1=OPEN 2=CLOSING 3=CLOSED -1=不存在
  WS_State__deps: ['$WS_CTX'],
  WS_State: function () {
    return WS_CTX.socket ? WS_CTX.socket.readyState : -1;
  },

  // 供 C# 侧读取页面协议，配合 WSS 强制校验（避免 HTTPS 混合内容）
  WS_IsSecurePage: function () {
    return (typeof location !== 'undefined' && location.protocol === 'https:') ? 1 : 0;
  },

  WS_SetEventTarget__deps: ['$WS_CTX'],
  WS_SetEventTarget: function (namePtr, methodPtr) {
    WS_CTX.target = UTF8ToString(namePtr) || WS_CTX.target;
    WS_CTX.method = UTF8ToString(methodPtr) || WS_CTX.method;
  },

  // 仅本机调试时由 C# 侧置 0；发布版本保持 1。
  WS_SetSecureMode__deps: ['$WS_CTX'],
  WS_SetSecureMode: function (on) { WS_CTX.requireSecure = on ? 1 : 0; }
});
