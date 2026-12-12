/* ============================================================================
 * GE · 原作素材渲染 / 音效 / 输入引擎（移植层）
 * ----------------------------------------------------------------------------
 * 素材全部来自电脑版 resources.assets / sharedassets* 导出的真实 Sprite（GOA），
 * 原样沿用、不做美术改动；仅剔除原作者与渠道痕迹（GOA_EXCLUDED）。
 * 移动方式沿用原作：VirtualRocker / Joystick 虚拟摇杆 + 俯视 2D + 镜头跟随。
 * 角色按原作分层路径组合：阴影 / 足部动作 / 身体 / 衣服 / 头发 / 武器。
 * FSB 不可解码 → 按 82 个原作音效名用 WebAudio 合成补齐音色（名称不变）。
 * ========================================================================== */
(function () {
  'use strict';
  var TILE = 40;
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d', { alpha: false });
  var W = 0, H = 0, DPR = 1;
  var cam = { x: 0, y: 0, zoom: 1 };
  var GOA = window.GOA || {}, FR = window.GOA_FRAMES || {}, ALIAS = window.GOA_ALIAS || {};
  var imgs = {}, frameImgs = {};

  function load(map, target) {
    Object.keys(map).forEach(function (k) {
      var im = new Image(); im.src = map[k]; target[k] = im;
    });
  }
  load(GOA, imgs);
  Object.keys(FR).forEach(function (k) { frameImgs[k] = FR[k].map(function (u) { var i = new Image(); i.src = u; return i; }); });

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.floor(W * DPR); cv.height = Math.floor(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize); resize();

  function sx(wx) { return (wx - cam.x) * cam.zoom + W / 2; }
  function sy(wy) { return (wy - cam.y) * cam.zoom + H / 2; }
  function w2s(wx, wy) { return { x: sx(wx), y: sy(wy) }; }
  function s2w(px, py) { return { x: (px - W / 2) / cam.zoom + cam.x, y: (py - H / 2) / cam.zoom + cam.y }; }
  function follow(wx, wy) { cam.x += (wx - cam.x) * 0.12; cam.y += (wy - cam.y) * 0.12; }
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }

  /* ---------------------------- 原作精灵绘制 ---------------------------- */
  function get(name) {
    var im = imgs[name];
    return (im && im.complete && im.naturalWidth) ? im : null;
  }
  // 以目标高度等比绘制，中心 x / 底边 y 对齐
  function spr(name, cx, by, h, opt) {
    var im = get(name); if (!im) return false;
    opt = opt || {};
    var s = (h || TILE) / im.height, w = im.width * s;
    var x = cx - w / 2, y = by - h;
    ctx.save();
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    if (opt.flip) { ctx.translate(cx * 2, 0); ctx.scale(-1, 1); }
    if (opt.rot) { ctx.translate(cx, by - h / 2); ctx.rotate(opt.rot); ctx.translate(-cx, -(by - h / 2)); }
    ctx.drawImage(im, x, y, w, h);
    ctx.restore();
    return true;
  }
  // 铺满格子的地皮
  function tileSpr(name, x, y, s, alpha) {
    var im = get(name); if (!im) return false;
    ctx.save(); if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(im, x, y, s + 1, s + 1); ctx.restore(); return true;
  }
  function alias(n) { return ALIAS[n] || n; }
  function frames(n) { return frameImgs[alias(n)] || null; }

  /* ---------------------------- 输入（沿用原作摇杆） ---------------------------- */
  var input = {
    keys: {}, joy: { x: 0, y: 0 }, mouse: { x: W / 2, y: H / 2, down: false },
    attack: false, justAttack: false, touch: false, act: function () {}
  };
  // 画面拖动移动（原作 DynamicJoystick 思路的兜底：按住画面任意处拖动即可走）
  var drag = { on: false, moved: false, id: null, sx: 0, sy: 0, x: 0, y: 0 };
  input.drag = drag;
  window.addEventListener('keydown', function (e) {
    if (/input|textarea/i.test((e.target || {}).tagName || '')) return;
    input.keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
    if (!e.repeat && GE.onKey) GE.onKey(e.code);
  });
  window.addEventListener('keyup', function (e) { input.keys[e.code] = false; });
  window.addEventListener('blur', function () { input.keys = {}; input.mouse.down = false; drag.on = false; drag.moved = false; input.joy.x = input.joy.y = 0; });
  cv.addEventListener('mousemove', function (e) { input.mouse.x = e.clientX; input.mouse.y = e.clientY; });
  cv.addEventListener('mousedown', function (e) { input.mouse.down = true; input.justAttack = true; input.mouse.x = e.clientX; input.mouse.y = e.clientY; });
  window.addEventListener('mouseup', function () { input.mouse.down = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // 指针拖动：鼠标 / 触摸 / 触控笔统一，拖出画布也不丢
  cv.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    drag.on = true; drag.moved = false; drag.id = e.pointerId; drag.sx = e.clientX; drag.sy = e.clientY;
    drag.x = 0; drag.y = 0; input.mouse.x = e.clientX; input.mouse.y = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', function (e) {
    input.mouse.x = e.clientX; input.mouse.y = e.clientY;
    if (!drag.on || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, d = Math.hypot(dx, dy);
    if (d < 16) { drag.x = 0; drag.y = 0; return; }
    drag.moved = true;
    var k = Math.min(1, d / 72);
    drag.x = dx / d * k; drag.y = dy / d * k;
  });
  function dragStop(e) {
    if (!drag.on || (e && e.pointerId !== drag.id)) return;
    drag.clickGuard = drag.moved;
    drag.on = false; drag.moved = false; drag.x = 0; drag.y = 0;
    try { cv.releasePointerCapture(drag.id); } catch (err) {}
  }
  cv.addEventListener('pointerup', dragStop);
  cv.addEventListener('pointercancel', dragStop);

  (function () {
    var joy = document.getElementById('joystick'), base = document.getElementById('joy-base'), knob = document.getElementById('joy-knob'), jid = null;
    function set(dx, dy) {
      var d = Math.hypot(dx, dy), m = 42;
      if (d > m) { dx = dx / d * m; dy = dy / d * m; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      input.joy.x = dx / m; input.joy.y = dy / m;
    }
    function clear() { jid = null; input.joy.x = 0; input.joy.y = 0; knob.style.transform = ''; }
    // 触摸：按下即朝该方向给出输入（不要求先移动手指），并阻止页面滚动
    joy.addEventListener('touchstart', function (e) {
      e.preventDefault(); e.stopPropagation();
      var t = e.changedTouches[0]; jid = t.identifier;
      var r = base.getBoundingClientRect();
      set(t.clientX - (r.left + r.width / 2), t.clientY - (r.top + r.height / 2));
    }, { passive: false });
    joy.addEventListener('touchmove', function (e) {
      if (jid === null) return;
      e.preventDefault(); e.stopPropagation();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i]; if (t.identifier !== jid) continue;
        var r = base.getBoundingClientRect();
        set(t.clientX - (r.left + r.width / 2), t.clientY - (r.top + r.height / 2));
      }
    }, { passive: false });
    // 桌面鼠标：按住摇杆任意处即可拖动（含外圈）
    joy.addEventListener('mousedown', function (e) {
      e.preventDefault(); e.stopPropagation(); jid = 'mouse';
      var r = base.getBoundingClientRect();
      set(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    });
    window.addEventListener('mousemove', function (e) {
      if (jid !== 'mouse') return;
      var r = base.getBoundingClientRect();
      set(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    });
    window.addEventListener('mouseup', function () { if (jid === 'mouse') clear(); });
    function end(e) {
      if (jid === null || jid === 'mouse') return;
      for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === jid) { clear(); break; }
    }
    window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
  })();
  document.getElementById('touchbtns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) input.act(b.dataset.act);
  });
  function axis() {
    var k = input.keys, x = 0, y = 0;
    if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1;
    if (k.KeyW || k.ArrowUp) y -= 1; if (k.KeyS || k.ArrowDown) y += 1;
    if (input.joy.x || input.joy.y) { x += input.joy.x; y += input.joy.y; }
    if (input.drag.x || input.drag.y) { x += input.drag.x; y += input.drag.y; }
    var d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    return { x: x, y: y };
  }

  /* ---------------------------- 音效（按原作 FSB 名合成） ---------------------------- */
  var AC = null, master = null, muted = false, bgmTimer = null;
  function unlock() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      AC = new C(); master = AC.createGain(); master.gain.value = .32; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
  }
  function tone(freq, dur, type, vol, slide) {
    if (!AC || muted) return;
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .18, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, hp) {
    if (!AC || muted) return;
    var n = Math.floor(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = AC.createBufferSource(); s.buffer = buf;
    var f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 600;
    var g = AC.createGain(); g.gain.value = vol || .12;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  function profile(n) {
    if (/爆炸|boom|炮|电磁|炎爆/.test(n)) return { f: 90, d: .34, t: 'sawtooth', v: .3, s: 38, no: .22 };
    if (/枪|ak|发射|激光|冲锋/.test(n)) return { f: 460, d: .09, t: 'square', v: .16, s: 120, no: .14 };
    if (/剑气|破空|挥|斩|打击|咬击|旋转/.test(n)) return { f: 620, d: .13, t: 'triangle', v: .18, s: 180, no: .1 };
    if (/buff|充能|蓄能|加速|冲刺|瞬移|光/.test(n)) return { f: 340, d: .26, t: 'sine', v: .16, s: 980 };
    if (/成功|得分|金币|保存|领取/.test(n)) return { f: 660, d: .2, t: 'sine', v: .18, s: 1180 };
    if (/失败|死亡/.test(n)) return { f: 260, d: .38, t: 'sawtooth', v: .2, s: 90 };
    if (/掉落|弹跳|轻/.test(n)) return { f: 420, d: .1, t: 'triangle', v: .14, s: 240 };
    if (/龙吟|巨鸟|叫|狼王/.test(n)) return { f: 150, d: .5, t: 'sawtooth', v: .2, s: 70 };
    if (/思味|孤独|战斗|睡觉|科研|俄罗斯方块/.test(n)) return { f: 220, d: .7, t: 'sine', v: .1, s: 330 };
    return { f: 380, d: .14, t: 'triangle', v: .15, s: 200 };
  }
  var sfx = {
    unlock: unlock,
    play: function (n) { var p = profile(n || ''); tone(p.f, p.d, p.t, p.v, p.s); if (p.no) noise(p.d, p.no, 500); },
    ui: function () { tone(700, .06, 'sine', .1, 900); },
    error: function () { tone(180, .2, 'square', .14, 120); },
    bgm: function (on) {
      if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
      if (!on) return;
      var s = 0, q = [220, 277, 330, 277, 247, 294, 349, 294];
      bgmTimer = setInterval(function () { if (!muted && AC) tone(q[s++ % 8], .55, 'sine', .045, q[s % 8]); }, 620);
    },
    setMute: function (m) { muted = m; if (master) master.gain.value = m ? 0 : .32; },
    get muted() { return muted; }
  };

  /* ---------------------------- 粒子 / 飘字 ---------------------------- */
  var parts = [];
  function burst(wx, wy, color, n, spd) {
    for (var i = 0; i < (n || 8); i++) {
      var a = Math.random() * Math.PI * 2, s = (spd || 90) * (.3 + Math.random());
      parts.push({ x: wx, y: wy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .4 + Math.random() * .4, c: color || '#ffb64d', r: 2 + Math.random() * 2 });
    }
  }
  function floatText(wx, wy, text, color) {
    var el = document.createElement('div'); el.className = 'float'; el.textContent = text;
    el.style.color = color || '#ffd66b'; var p = w2s(wx, wy);
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    document.getElementById('float-layer').appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  }
  function stepFx(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
  }
  function drawFx() {
    parts.forEach(function (p) {
      var q = w2s(p.x, p.y); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      ctx.fillStyle = p.c; ctx.fillRect(q.x - p.r, q.y - p.r, p.r * 2, p.r * 2);
    }); ctx.globalAlpha = 1;
  }

  /* ---------------------------- 基础绘制工具 ---------------------------- */
  function rr(x, y, w, h, c, r) { ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r || 2); else ctx.rect(x, y, w, h); ctx.fill(); }
  function txt(s, x, y, c, size, align) { ctx.fillStyle = c || '#fff'; ctx.font = (size || 11) + 'px -apple-system,"PingFang SC",sans-serif'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function hpbar(x, y, w, pct, c) { ctx.fillStyle = '#000a'; ctx.fillRect(x - 1, y - 1, w + 2, 6); ctx.fillStyle = c || '#ff5e7a'; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, pct)), 4); }

  /* ---------------------------- 地形（原作地皮 + 原作装饰） ---------------------------- */
  var GROUND = { '森林': '森林地皮', '花海': '草地地皮', '竹林': '草地(竹林)', '沙漠': '沙漠地皮',
                 '遗迹': '遗迹地皮', '水': '水2', '岩石': '沙漠地皮' };
  var DECO = { '森林': '松树', '竹林': '树干', '花海': '三色千牛花', '沙漠': '普通石头',
               '遗迹': '石门', '岩石': '矿石', '水': '' };
  function terrain(gx, gy, t) {
    var p = w2s(gx * TILE, gy * TILE), s = TILE * cam.zoom, x = p.x, y = p.y;
    if (x < -s || y < -s || x > W + s || y > H + s) return;
    var gn = GROUND[t.n] || '草地地皮';
    if (!tileSpr(gn, x, y, s)) { ctx.fillStyle = t.c; ctx.fillRect(x, y, s + 1, s + 1); }
    var h = hash(gx, gy), deco = DECO[t.n];
    if (t.n === '水') {
      ctx.strokeStyle = '#7fb6e855'; ctx.lineWidth = 1.5;
      var o = (Date.now() / 900 + h * 6) % 6;
      ctx.beginPath(); ctx.moveTo(x + 4, y + s * .35 + o); ctx.lineTo(x + s - 4, y + s * .35 + o);
      ctx.moveTo(x + 4, y + s * .72 - o); ctx.lineTo(x + s - 4, y + s * .72 - o); ctx.stroke();
    } else if (deco) {
      var dense = (t.n === '森林' || t.n === '竹林');
      if (h > (dense ? .84 : .93)) {
        spr(deco, x + s * (.3 + .4 * hash(gx + 1, gy)), y + s * (.72 + .1 * hash(gx, gy + 1)),
            s * (dense ? .62 : .46), { alpha: .94 });
      }
    }
  }

  /* ---------------------------- 玩家（原作分层角色） ---------------------------- */
  var curWeapon = '石斧';
  function player(e) {
    var p = w2s(e.x, e.y), z = cam.zoom, s = 44 * z;
    spr('阴影', p.x, p.y + s * .42, s * .26, { alpha: .7 });
    // 足部动作 / 跑步烟尘
    var moving = e.moving;
    if (moving) spr('跑步烟尘2', p.x - s * .22, p.y + s * .12, s * .3, { alpha: .5 });
    spr('足部动作', p.x, p.y + s * .1, s * .16);
    // 身体 / 衣服 / 头发（对应 整体/身体、身体/护甲、头部/发型）
    spr('身体', p.x, p.y + s * .02, s * .62);
    if (!spr('黄色新手衣服', p.x, p.y + s * .0, s * .6)) spr('兔兔衣', p.x, p.y, s * .6);
    spr('黄色头发', p.x, p.y - s * .34, s * .42);
    // 武器（对应 整体/武器/武器）
    var wn = alias(curWeapon);
    ctx.save();
    if (e.aim) { ctx.translate(p.x + s * .28, p.y - s * .12); ctx.rotate(e.aim); ctx.translate(-(p.x + s * .28), -(p.y - s * .12)); }
    spr(wn, p.x + s * .46, p.y - s * .06, s * .42, { flip: Math.cos(e.aim || 0) < 0 });
    ctx.restore();
    if (e.invis) { ctx.globalAlpha = .45; }
    ctx.globalAlpha = 1;
    hpbar(p.x - s * .5, p.y - s * .78, s, e.hp / e.maxHp, '#5fd38a');
    txt(e.name, p.x, p.y - s * 1.02, '#cfe2f5', 10 * z);
  }

  /* ---------------------------- 怪物 / BOSS（原作怪物精灵 + 序列帧） ---------------------------- */
  function monster(e) {
    var p = w2s(e.x, e.y), z = cam.zoom, s = (e.boss ? 66 : 44) * z;
    spr('阴影', p.x, p.y + s * .3, s * .22, { alpha: .6 });
    var n = alias(e.name), fs = frames(n), im = null;
    if (fs && fs.length) {
      var idx = Math.floor(Date.now() / 140) % fs.length;
      im = fs[idx];
      if (im && im.complete && im.naturalWidth) {
        var k = s / im.height; ctx.drawImage(im, p.x - im.width * k / 2, p.y + s * .28 - s, im.width * k, s);
      }
    }
    if (!im || !im.complete || !im.naturalWidth) {
      if (!spr(n, p.x, p.y + s * .28, s)) {
        spr('兔子怪改', p.x, p.y + s * .28, s);
      }
    }
    if (e.boss) { ctx.strokeStyle = '#ff5e7a'; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.ellipse(p.x, p.y, s * .45, s * .5, 0, 0, 7); ctx.stroke(); }
    hpbar(p.x - s * .42, p.y - s * .62, s * .84, e.hp / e.maxHp, e.boss ? '#ff5e7a' : '#e8804a');
    txt(e.name + (e.boss ? '' : ' Lv' + (e.lv || 1)), p.x, p.y - s * .84, e.boss ? '#ff9aad' : '#d9e4ee', (e.boss ? 12 : 10) * z);
    if (e.slow > 0) { ctx.strokeStyle = '#4fa8ff88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, s * .5, s * .55, 0, 0, 7); ctx.stroke(); }
  }

  /* ---------------------------- 建筑（原作建筑精灵） ---------------------------- */
  function build(b) {
    var p = w2s(b.gx * TILE + TILE / 2, b.gy * TILE + TILE / 2), z = cam.zoom, s = TILE * z;
    var n = alias(b.n);
    var h = (b.fn === 'wall' || b.fn === 'door') ? s : s * 1.18;
    if (!spr(n, p.x, p.y + s * .48, h)) {
      rr(p.x - s * .4, p.y - s * .4, s * .8, s * .8, '#8a7a5a', 3 * z);
    }
    if (b.hp < b.maxHp) hpbar(p.x - s * .38, p.y - s * .56, s * .76, b.hp / b.maxHp, '#5fd38a');
  }

  function drop(d) {
    var p = w2s(d.x, d.y), z = cam.zoom;
    var n = alias(d.n), y = p.y + Math.sin(Date.now() / 300 + d.seed) * 2 * z;
    if (!spr(n, p.x, y + 10 * z, 22 * z)) {
      rr(p.x - 6 * z, y - 6 * z, 12 * z, 12 * z, '#f0b64d', 2 * z);
    }
  }
  function bullet(b) {
    var p = w2s(b.x, b.y), z = cam.zoom;
    if (!spr('炎爆弹小', p.x, p.y + 5 * z, 18 * z)) {
      ctx.fillStyle = b.color || '#ffd66b'; ctx.beginPath(); ctx.arc(p.x, p.y, (b.r || 4) * z, 0, 7); ctx.fill();
    }
  }
  function buildCursor(gx, gy, ok) {
    var p = w2s(gx * TILE, gy * TILE), s = TILE * cam.zoom;
    if (!tileSpr(ok ? '绿格' : '红格', p.x, p.y, s, .85)) {
      ctx.fillStyle = ok ? '#5fd38a55' : '#ff5e7a55'; ctx.fillRect(p.x, p.y, s, s);
    }
    ctx.strokeStyle = ok ? '#5fd38a' : '#ff5e7a'; ctx.lineWidth = 2; ctx.strokeRect(p.x + 1, p.y + 1, s - 2, s - 2);
  }
  function icon(key, x, y, w, h) {
    var im = get(alias(key) || key); if (im) { ctx.drawImage(im, x, y, w, h); return true; } return false;
  }
  function vignette(dayT) { if (dayT > .62) { ctx.fillStyle = 'rgba(10,16,40,' + ((dayT - .62) * .5) + ')'; ctx.fillRect(0, 0, W, H); } }
  function clear() { ctx.fillStyle = '#0c131c'; ctx.fillRect(0, 0, W, H); }

  /* ---------------------------- 原作 UI 精灵注入 ---------------------------- */
  function uiImg(name, cls, style) {
    if (!GOA[name]) return null;
    var el = document.createElement('img'); el.src = GOA[name]; el.className = cls || '';
    if (style) el.setAttribute('style', style);
    el.alt = name; return el;
  }
  function applyUI() {
    var base = document.getElementById('joy-base'), knob = document.getElementById('joy-knob');
    if (GOA['AllAxis_Ridged']) { base.style.backgroundImage = 'url(' + GOA['AllAxis_Ridged'] + ')'; base.style.backgroundSize = '100% 100%'; }
    if (GOA['Handle_Plain']) { knob.style.backgroundImage = 'url(' + GOA['Handle_Plain'] + ')'; knob.style.backgroundSize = '100% 100%'; }
    var av = document.getElementById('hud-avatar');
    if (GOA['黄色头发']) { var i = uiImg('黄色头发', '', 'width:30px;height:30px;object-fit:contain'); if (i) { av.textContent = ''; av.appendChild(i); } }
    ['stat'].forEach(function () {});
    $$('.stat').forEach(function (el, idx) {
      var names = ['星云币 1', '进化石图标+', '系统图标', '背包UI'];
      var im = uiImg(names[idx] || '系统图标', '', 'width:15px;height:15px;object-fit:contain;vertical-align:middle;margin-right:3px');
      if (im) el.insertBefore(im, el.firstChild);
    });
    var bar = document.querySelector('.bar.hp'); if (bar && GOA['血条']) { bar.style.backgroundImage = 'url(' + GOA['血条'] + ')'; bar.style.backgroundSize = '100% 100%'; }
  }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  window.GE = {
    TILE: TILE, cv: cv, ctx: ctx, cam: cam, input: input, sfx: sfx, imgs: imgs,
    get W() { return W; }, get H() { return H; },
    resize: resize, w2s: w2s, s2w: s2w, follow: follow, axis: axis,
    burst: burst, floatText: floatText, stepFx: stepFx, drawFx: drawFx, parts: parts,
    terrain: terrain, player: player, monster: monster, build: build, drop: drop, bullet: bullet,
    buildCursor: buildCursor, icon: icon, vignette: vignette, clear: clear, rr: rr, txt: txt, hpbar: hpbar,
    hash: hash, onKey: null,
    setWeapon: function (n) { curWeapon = n; }, applyUI: applyUI, spr: spr, alias: alias
  };
  setTimeout(applyUI, 0);
})();
