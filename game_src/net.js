/* ============================================================================
 * GWKC_NET · 服务端接口预留层（对齐 backend /v1 契约，强制 WSS）
 * ----------------------------------------------------------------------------
 * 设计目标：单文件「点开即玩」，同时为后期接服务器/聊天室/联机留好完整接口。
 *  1) 默认 offline：所有接口走本地离线降级，游戏零网络请求即可完整游玩；
 *  2) 打开 enabled + 填 baseUrl/wsBaseUrl 即切换为线上模式，无需改动玩法代码；
 *  3) 端点与 /workspace/backend/server.py、backend/api.yaml 的 /v1/* 一一对齐；
 *  4) 传输强制 WSS（沿用「联机架构换成 wss」结论），拒绝非安全 ws://。
 *
 * 玩法层只需调用 GWKC_NET.* 与监听 GWKC_NET.on(event, fn)。
 * ========================================================================== */
(function () {
  'use strict';

  var ENDPOINTS = {
    health:        { m: 'GET',    p: '/v1/health',            d: '健康检查' },
    guest:         { m: 'POST',   p: '/v1/auth/guest',        d: '游客鉴权，换 token' },
    config:        { m: 'GET',    p: '/v1/config',            d: '下发传输/功能配置' },
    regions:       { m: 'GET',    p: '/v1/regions',           d: 'WSS 大区列表' },
    rooms:         { m: 'GET',    p: '/v1/rooms',             d: '房间列表' },
    roomCreate:    { m: 'POST',   p: '/v1/rooms',             d: '创建世界/房间' },
    roomGet:       { m: 'GET',    p: '/v1/rooms/{rid}',       d: '房间详情' },
    roomJoin:      { m: 'POST',   p: '/v1/rooms/{rid}/join',  d: '加入房间' },
    roomLeave:     { m: 'DELETE', p: '/v1/rooms/{rid}/leave', d: '离开房间' },
    matchmaking:   { m: 'POST',   p: '/v1/matchmaking/random',d: '随机匹配' },
    assetManifest: { m: 'GET',    p: '/v1/assets/manifest',   d: '远端资源清单' },
    assetGet:      { m: 'GET',    p: '/v1/assets/{id}',       d: '按 id 拉取资源' },
    assetReport:   { m: 'POST',   p: '/v1/assets/report',     d: '资源使用上报' },
    wsChat:        { m: 'WSS',    p: '/v1/ws/chat',           d: '聊天室长连接' },
    wsRoom:        { m: 'WSS',    p: '/v1/ws/room',           d: '联机房间长连接' }
  };

  var cfg = {
    enabled: false,                       // offline by default：点开即玩
    baseUrl: 'https://game.example.com',  // 后期改成真实 HTTPS 地址
    wsBaseUrl: 'wss://game.example.com',  // 后期改成真实 WSS 地址
    requireSecure: true,                  // 强制 TLS / WSS
    allowInsecureLocalDev: false,
    apiPrefix: '/v1',
    region: '', token: '', userId: '', roomId: '',
    timeout: 6000
  };

  var listeners = {};
  var sockets = { chat: null, room: null };
  var state = { mode: 'offline', connected: false, chat: false, room: false, lastError: '' };

  function on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return function () { off(ev, fn); }; }
  function off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(function (f) { return f !== fn; }); }
  function emit(ev, a, b) { (listeners[ev] || []).forEach(function (f) { try { f(a, b); } catch (e) { console.warn('[NET] listener', ev, e); } }); }

  function secureUrl(u, ws) {
    if (!u) return u;
    if (cfg.requireSecure) {
      if (ws && /^ws:\/\//i.test(u)) throw new Error('WSS_REQUIRED：联机架构已固定为 wss，拒绝 ws:// 连接');
      if (!ws && /^http:\/\//i.test(u)) {
        if (!cfg.allowInsecureLocalDev) throw new Error('HTTPS_REQUIRED：请配置 https 地址');
      }
    }
    return u.replace(/\/+$/, '');
  }

  function configure(opts) {
    // 原子校验：任何非法配置都不写入 cfg，避免「校验抛错但状态已切线上」的残留
    var next = Object.assign({}, cfg, opts || {});
    if (next.enabled) {
      secureUrl(next.baseUrl, false);
      next.wsBaseUrl = next.wsBaseUrl || next.baseUrl.replace(/^https:/, 'wss:');
      secureUrl(next.wsBaseUrl, true);
    }
    Object.assign(cfg, next);
    state.mode = cfg.enabled ? 'online' : 'offline';
    try { localStorage.setItem('gwk_net_cfg', JSON.stringify({ enabled: cfg.enabled, baseUrl: cfg.baseUrl, wsBaseUrl: cfg.wsBaseUrl })); } catch (e) {}
    emit('config', cfg);
    emit('state', snapshot());
    return cfg;
  }
  function loadSaved() {
    try {
      var c = JSON.parse(localStorage.getItem('gwk_net_cfg') || 'null');
      if (c && c.enabled) configure(c);
    } catch (e) {}
  }

  function snapshot() { return Object.assign({ endpoints: ENDPOINTS }, state, {}, { cfg: { enabled: cfg.enabled, baseUrl: cfg.baseUrl, wsBaseUrl: cfg.wsBaseUrl, requireSecure: cfg.requireSecure, region: cfg.region, roomId: cfg.roomId, token: cfg.token ? '***' : '' } }); }

  /* ---------------------------- REST ---------------------------- */
  // 统一入口：GWKC_NET.call('rooms') / call('roomJoin',{rid:'x'},{name:'p'})
  function call(key, params, body) {
    var ep = ENDPOINTS[key];
    if (!ep) return Promise.reject(new Error('UNKNOWN_ENDPOINT: ' + key));
    if (!cfg.enabled) return Promise.resolve(offline(key, params, body));
    var path = ep.p.replace(/\{(\w+)\}/g, function (_, k) { return encodeURIComponent((params || {})[k] || ''); });
    var url = secureUrl(cfg.baseUrl, false) + path;
    var opt = { method: ep.m, headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout ? AbortSignal.timeout(cfg.timeout) : undefined };
    if (cfg.token) opt.headers.Authorization = 'Bearer ' + cfg.token;
    if (body !== undefined && ep.m !== 'GET') opt.body = JSON.stringify(body);
    return fetch(url, opt).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' @ ' + path);
      return r.json();
    }).then(function (d) {
      emit('response', key, d);
      return d && d.data !== undefined ? d.data : d;
    }).catch(function (e) {
      state.lastError = String(e.message || e); emit('error', key, e); emit('state', snapshot());
      throw e;
    });
  }

  // 离线降级：返回与线上同构的本地数据，玩法层无需分支
  function offline(key, params, body) {
    switch (key) {
      case 'health':      return { status: 'offline', version: '0.40A3' };
      case 'guest':       return { token: 'offline-token', userId: 'local-player' };
      case 'config':      return { transport: { http: 'local', ws: 'wss', requireSecure: true }, features: { chat: false, multiplayer: false } };
      case 'regions':     return [{ id: 'local', name: '本地单机', wsUrl: 'wss://game.example.com/v1/ws/chat' }];
      case 'rooms':       return [];
      case 'roomCreate':  return { id: 'local', name: (body && body.name) || '测试场景', private: false };
      case 'roomGet':     return { id: (params || {}).rid || 'local', players: 1 };
      case 'roomJoin':    return { ok: true, id: (params || {}).rid };
      case 'roomLeave':   return { ok: true };
      case 'matchmaking': return { id: null, reason: 'offline' };
      case 'assetManifest': return { items: [], source: 'embedded' }; // 资源已内嵌，无需远端
      case 'assetGet':    return null;
      case 'assetReport': return { ok: true };
      default:            return null;
    }
  }

  /* ---------------------------- WebSocket / WSS ---------------------------- */
  function wsUrl(kind) {
    var ep = kind === 'room' ? ENDPOINTS.wsRoom : ENDPOINTS.wsChat;
    return secureUrl(cfg.wsBaseUrl, true) + ep.p +
      (cfg.token ? '?token=' + encodeURIComponent(cfg.token) : '');
  }
  function connect(kind, handlers) {
    kind = kind === 'room' ? 'room' : 'chat';
    var h = handlers || {};
    if (!cfg.enabled) {
      emit('state', snapshot());
      return { offline: true, send: function () {}, close: function () {} }; // 离线空实现
    }
    close(kind);
    var url = wsUrl(kind);
    var ws;
    try { ws = new WebSocket(url); } catch (e) { emit('error', kind, e); return { offline: true, send: function () {}, close: function () {} }; }
    sockets[kind] = ws;
    ws.onopen = function () {
      state.connected = true; state[kind] = true; emit('state', snapshot()); emit('open', kind);
      if (h.onOpen) h.onOpen();
    };
    ws.onmessage = function (e) {
      var msg; try { msg = JSON.parse(e.data); } catch (_) { msg = { type: 'raw', data: e.data }; }
      if (msg.type === 'welcome') { emit('welcome', kind, msg); }
      emit('message', kind, msg);
      if (h.onMessage) h.onMessage(msg);
    };
    ws.onerror = function (e) { state.lastError = 'WSS error'; emit('error', kind, e); emit('state', snapshot()); };
    ws.onclose = function () { state[kind] = false; state.connected = state.chat || state.room; emit('close', kind); emit('state', snapshot()); };
    return {
      ws: ws,
      send: function (o) { return send(kind, o); },
      close: function () { close(kind); }
    };
  }
  function send(kind, obj) {
    var ws = sockets[kind === 'room' ? 'room' : 'chat'];
    if (!ws || ws.readyState !== 1) { return false; }
    ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj));
    return true;
  }
  function close(kind) {
    var k = kind === 'room' ? 'room' : 'chat';
    if (sockets[k]) { try { sockets[k].close(); } catch (e) {} sockets[k] = null; }
    state[k] = false;
  }

  /* ---------------------------- 业务便捷方法 ---------------------------- */
  var api = {
    // 配置
    configure: configure, get config() { return Object.assign({}, cfg); }, get state() { return snapshot(); },
    get endpoints() { return ENDPOINTS; }, on: on, off: off, call: call,
    // REST
    health: function () { return call('health'); },
    login: function (name) { return call('guest', {}, { name: name || '进化者' }).then(function (d) { cfg.token = d.token || ''; cfg.userId = d.userId || ''; return d; }); },
    getConfig: function () { return call('config'); },
    getRegions: function () { return call('regions').then(function (r) { var a = Array.isArray(r) ? r : (r.regions || []); a.forEach(function (x) { if (x.wsUrl && !/^wss:\/\//i.test(x.wsUrl)) throw new Error('WSS_REQUIRED：大区下发了非 wss 地址'); }); emit('regions', a); return a; }); },
    listRooms: function () { return call('rooms'); },
    createRoom: function (name, priv) { return call('roomCreate', {}, { name: name, private: !!priv }).then(function (d) { cfg.roomId = d.id || ''; emit('room', d); return d; }); },
    joinRoom: function (rid) { return call('roomJoin', { rid: rid }, {}).then(function (d) { cfg.roomId = rid; return d; }); },
    leaveRoom: function () { return call('roomLeave', { rid: cfg.roomId }, {}); },
    matchmaking: function () { return call('matchmaking', {}, {}); },
    assetManifest: function () { return call('assetManifest'); },
    asset: function (id) { return call('assetGet', { id: id }); },
    reportAsset: function (id, ok) { return call('assetReport', {}, { id: id, ok: ok }); },
    // WSS
    connectChat: function (h) { return connect('chat', h); },
    connectRoom: function (h) { return connect('room', h); },
    sendChat: function (text) { return send('chat', { type: 'chat', text: text, userId: cfg.userId }); },
    sendRoom: function (o) { return send('room', o); },
    disconnect: function () { close('chat'); close('room'); emit('state', snapshot()); },
    // 后期联机同步钩子（玩法层可按需调用/监听）
    syncPlayer: function (p) { return send('room', { type: 'player', data: p }); },
    syncWorld: function (w) { return send('room', { type: 'world', data: w }); },
    syncEnemy: function (e) { return send('room', { type: 'enemy', data: e }); },
    syncBuild: function (b) { return send('room', { type: 'build', data: b }); },
    syncBullet: function (b) { return send('room', { type: 'bullet', data: b }); }
  };

  loadSaved();
  window.GWKC_NET = api;
  if (window.GD) window.GD.netEndpoints = ENDPOINTS;
})();
