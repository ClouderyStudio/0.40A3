/* ============================================================================
 * 《怪物狂潮》0.40A3 · 玩法层（按原作移植）
 * 素材：电脑版 resources.assets / sharedassets* 原样导出（2,370 Sprite + 437 Texture2D），
 *      内嵌 331 个原作精灵实体 + 22 组序列帧；原作者痕迹 49 个实体已剔除。
 * 依据：Assembly-CSharp.dll 434 类型 / 1,824 方法签名 + 1,368 份结构描述
 *      + 1,714 条资源路径 + 8,411 条原版字符串字面量。
 * 说明：IL2CPP AOT 机器码不可逆，伤害/血量/成本等具体数值无法从包内取出，
 *      集中在 game_src/data.js 统一可调；玩法流程与移动方式保持原样。
 * ========================================================================== */
(function () {
  'use strict';
  var GD = window.GD, GE = window.GE, NET = window.GWKC_NET, GA = window.GA || {};
  var GOA = window.GOA || {}, ALIAS = window.GOA_ALIAS || {};
  function goaOf(n) { return GOA[ALIAS[n] || n] || null; }
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var T = GE.TILE;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var ri = function (a, b) { return Math.floor(rnd(a, b + 1)); };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  /* ============================ 游戏状态 ============================ */
  var G = {
    scene: 'logo', running: false, paused: false,
    player: null, enemies: [], builds: [], drops: [], bullets: [],
    day: 1, dayT: 0, timeScale: 1, waveDone: {}, lastWave: 0,
    kill: 0, waves: 0, buildMode: null, cursor: { gx: 0, gy: 0 },
    tech: {}, blueprints: {}, forgeQueue: [], chatLog: [], tab: 'bag',
    autoAttack: true, sound: true, netChatOpen: false,
    terrainCache: {}, lastSave: 0, noticeT: 0, boss: null, stats: { dmg: 0, built: 0, picked: 0 }
  };
  var EVOS = ['普通人', '脑域进化者', '体域进化者', '异能进化者'];
  var EVO_BONUS = { '普通人': {}, '脑域进化者': { intel: 3, star: 1 }, '体域进化者': { wrist: 3, hard: 2 }, '异能进化者': { star: 4 } };
  var ATTRK = GD.attrs.map(function (a) { return a.k; });
  var WEP_ICON = { '近战': '⚔', '远程': '➶', '范围': '✷' };
  var BUILD_ICON = { wall: '▤', door: '▥', slow: '❄', damage: '✖', boom: '✹', turret: '⌖', sleep: '⌂', heal: '✚', tech: '⚗', iron: '⚒', intensify: '✦', bullet: '▣', storage: '▦', bridge: '═', sign: '⚑' };

  function newPlayer(name, evo) {
    var p = {
      name: name || '进化者', evo: evo || '普通人', x: 0, y: 0, aim: 0,
      hp: 100, maxHp: 100, mp: 50, maxMp: 50, exp: 0, lv: 1,
      fatigue: 0, hunger: 100, coin: 100, techPt: 0, evoPt: 0, evoLv: 0,
      attr: { wrist: 1, hard: 1, intel: 1, star: 1, hunger: 1, fatigue: 1, speed: 1, load: 1 },
      bag: {}, weapons: [0, 3, 10, 26, 33], slot: 0, skills: [0, 5], skillSlot: 0,
      invis: 0, atkCd: 0, hurtCd: 0, skillCd: 0, dead: false, reviveT: 0
    };
    var b = EVO_BONUS[p.evo] || {};
    Object.keys(b).forEach(function (k) { p.attr[k] += b[k]; });
    p.bag['树枝'] = 12; p.bag['铁矿石'] = 8; p.bag['智慧果'] = 4;
    return p;
  }
  function weapon() { return GD.weapons[G.player.weapons[G.player.slot]] || GD.weapons[0]; }
  function atkPower() { var w = weapon(); return Math.round((w.atk + 6 + G.player.attr.wrist * 2) * (1 + G.player.lv * .04)); }
  function maxLoad() { return 30 + G.player.attr.load * 10; }
  function load() { var s = 0, it = {}; GD.items.forEach(function (i) { it[i.n] = i; }); Object.keys(G.player.bag).forEach(function (k) { s += (it[k] ? it[k].w : 1) * G.player.bag[k]; }); return s; }
  function speed() { var f = 1 - (G.player.fatigue > 70 ? (G.player.fatigue - 70) / 100 : 0), o = load() > maxLoad() ? .55 : 1; return 155 * (1 + G.player.attr.speed * .04) * f * o; }
  function sfxName(kw) { var a = GD.audio.filter(function (n) { return kw.test(n); }); return a.length ? pick(a) : pick(GD.audio); }

  /* ============================ 世界 / 地形 ============================ */
  // 低频值噪声：对应原作 NewWorld / ApplyRegion 的“区域成片”生成，而非逐格随机
  function vnoise(x, y, seed) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = GE.hash(xi + seed * 17.3, yi + seed * 31.7), b = GE.hash(xi + 1 + seed * 17.3, yi + seed * 31.7),
        c = GE.hash(xi + seed * 17.3, yi + 1 + seed * 31.7), d = GE.hash(xi + 1 + seed * 17.3, yi + 1 + seed * 31.7);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }
  function terrainAt(gx, gy) {
    var k = gx + ',' + gy;
    if (G.terrainCache[k]) return G.terrainCache[k];
    var d = Math.hypot(gx, gy), idx;
    var e = vnoise(gx / 8.5, gy / 8.5, 1);       // 生物群系（大块）
    var m = vnoise(gx / 4.2, gy / 4.2, 2);       // 岩石 / 竹林（中块）
    var w = vnoise(gx / 10, gy / 10, 3);         // 水域（大块，成湖）
    if (d < 6) idx = 1;                          // 出生营地：草地
    else if (w > .815) idx = 5;                  // 水
    else if (d > 26 && e > .60) idx = 3;         // 沙漠
    else if (d > 18 && e < .30) idx = 4;         // 遗迹
    else if (m > .72) idx = 6;                   // 岩石
    else if (e > .58) idx = 2;                   // 竹林
    else if (e > .41) idx = 0;                   // 森林
    else idx = 1;                                // 花海
    var t = GD.terrain[idx];
    G.terrainCache[k] = t;
    return t;
  }
  function regionAt(gx, gy) { return GD.regions[Math.floor(Math.abs(GE.hash(gx * .13, gy * .13)) * GD.regions.length)]; }
  function buildAt(gx, gy) { for (var i = 0; i < G.builds.length; i++) if (G.builds[i].gx === gx && G.builds[i].gy === gy) return G.builds[i]; return null; }
  function canBuild(gx, gy) {
    var p = G.player, d = Math.hypot(gx * T + T / 2 - p.x, gy * T + T / 2 - p.y);
    if (d > 200) return false;
    if (terrainAt(gx, gy).n === '水') return false;
    if (buildAt(gx, gy)) return false;
    if (Math.abs(gx * T + T / 2 - p.x) < 18 && Math.abs(gy * T + T / 2 - p.y) < 18) return false;
    return true;
  }
  function seedWorld() {
    // 起始区域散布可采集资源点（对应 ItemOnWorld / ItemDrop）
    for (var i = 0; i < 26; i++) {
      var gx = ri(-14, 14), gy = ri(-14, 14), t = terrainAt(gx, gy);
      if (!t.res) continue;
      G.drops.push({ x: gx * T + T / 2, y: gy * T + T / 2, n: t.res, num: ri(1, 3), seed: Math.random() * 9, world: true, color: '#7fc98a' });
    }
    // 起始庇护：两堵墙 + 帐篷（对应 BuildBase 初始引导）
    [[-2, -2, 0], [-1, -2, 0], [0, -2, 0]].forEach(function (a) { placeBuild(GD.builds[0], a[0], a[1], true); });
    placeBuild(GD.builds[12], 2, 2, true);
  }

  /* ============================ 提示 / 弹窗 ============================ */
  function toast(s, cls) {
    var d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d.textContent = s;
    $('#toast-box').appendChild(d); setTimeout(function () { d.remove(); }, 2600);
  }
  function notice(s, t) {
    $('#notice').textContent = s; $('#notice').classList.add('show'); G.noticeT = t || 2.4;
  }
  function dialog(title, body, buttons) {
    $('#dlg-title').textContent = title; $('#dlg-body').innerHTML = body;
    $('#dlg-btns').innerHTML = '';
    (buttons || [{ t: '确定', f: null }]).forEach(function (b) {
      var el = document.createElement('button'); el.className = 'bigbtn' + (b.pri ? '' : ' ghost'); el.textContent = b.t;
      el.onclick = function () { $('#dialog').classList.add('hide'); if (b.f) b.f(); };
      $('#dlg-btns').appendChild(el);
    });
    $('#dialog').classList.remove('hide');
  }

  /* ============================ 战斗 ============================ */
  function nearestEnemy(range) {
    var best = null, bd = range || 1e9, p = G.player;
    G.enemies.forEach(function (e) { var d = dist(e, p); if (d < bd) { bd = d; best = e; } });
    return best;
  }
  function fire(target) {
    var p = G.player, w = weapon();
    var a = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.atan2(GE.input.mouse.y - GE.H / 2, GE.input.mouse.x - GE.W / 2);
    p.aim = a;
    p.atkCd = 1 / (w.spd * (1 + p.attr.wrist * .02));
    if (w.t === '近战') {
      // 近战：扇形即时判定（Weapon.Attacking / OnTriggerEnter2D）
      var reach = 28 + w.rng * T * .6;
      G.enemies.forEach(function (e) {
        if (dist(e, p) < reach + 12) {
          var ang = Math.atan2(e.y - p.y, e.x - p.x), dd = Math.abs(((ang - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (dd < .95) hurtEnemy(e, atkPower(), true);
        }
      });
      G.builds.forEach(function (b) {});
      GE.burst(p.x + Math.cos(a) * reach * .7, p.y + Math.sin(a) * reach * .7, '#ffe2a0', 5, 60);
      GE.sfx.play(sfxName(/剑气|破空|打击|斩/));
    } else {
      G.bullets.push({ x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,
        dmg: atkPower(), life: 1.5, r: w.t === '范围' ? 6 : 4, aoe: w.t === '范围' ? 46 : 0,
        color: w.q >= 5 ? '#ff9a5c' : w.q >= 4 ? '#b57bff' : '#ffd66b' });
      GE.sfx.play(sfxName(/发射|枪|炮|激光/));
    }
    p.mp = Math.min(p.maxMp, p.mp + .4);
    p.fatigue = clamp(p.fatigue + .12, 0, 100);
    if (NET.config.enabled && NET.state.room) NET.syncBullet({ x: p.x, y: p.y, a: a, t: Date.now() });
  }
  function hurtEnemy(e, dmg, crit) {
    e.hp -= dmg; e.hate = 1; G.stats.dmg += dmg;
    GE.floatText(e.x, e.y - 14, (crit && Math.random() < .18 ? '暴击 ' : '') + Math.round(dmg), crit ? '#ffd66b' : '#ff9a9a');
    GE.burst(e.x, e.y, e.color || '#e9dfc9', 4, 70);
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    var i = G.enemies.indexOf(e); if (i < 0) return;
    G.enemies.splice(i, 1); G.kill++;
    GE.burst(e.x, e.y, e.boss ? '#ff5e7a' : '#e8d9b0', e.boss ? 30 : 10, 150);
    GE.sfx.play(sfxName(e.boss ? /爆炸|成功/ : /轻打击|掉落/));
    var exp = e.boss ? 180 : 8 + (e.lv || 1) * 3;
    addExp(exp);
    // 掉落（ItemDrop / ItemDropManager）
    var n = e.boss ? ri(4, 7) : Math.random() < .62 ? 1 : 0;
    var pool = ['树枝', '铁矿石', '铁块', '破裂钢板', '智慧果', '进化石', '强化石', '火药', '铜块'];
    for (var j = 0; j < n; j++) {
      var it = e.boss && Math.random() < .35 ? pick(['狼灵结晶', '进化石', '银杏药丸']) : pick(pool);
      G.drops.push({ x: e.x + rnd(-18, 18), y: e.y + rnd(-18, 18), n: it, num: e.boss ? ri(2, 5) : 1, seed: Math.random() * 9, color: '#f0b64d' });
    }
    if (e.boss) { G.player.coin += 25; G.player.techPt += 3; toast('击杀 ' + e.name + '！获得 25 星云币 / 3 科技点', 'ok'); $('#bossbar').classList.add('hide'); G.boss = null; }
    if (Math.random() < .06) { addItem('进化石', 1); toast('获得了：进化石 ×1', 'ok'); }
  }
  function addExp(n) {
    var p = G.player; p.exp += n;
    while (p.exp >= p.lv * 60) { p.exp -= p.lv * 60; p.lv++; p.maxHp += 8; p.hp = p.maxHp; p.maxMp += 2; p.mp = p.maxMp; p.evoPt += 1; p.techPt += 1; toast('进化等级提升！Lv.' + p.lv + ' 获得进化点 / 科技点', 'ok'); GE.sfx.play(sfxName(/成功|buff/)); }
  }
  function playerHurt(dmg) {
    var p = G.player; if (p.hurtCd > 0 || p.dead || p.invis > 0) return;
    p.hurtCd = .55;
    var real = Math.max(1, Math.round(dmg * (100 / (100 + p.attr.hard * 9))));
    p.hp -= real; GE.floatText(p.x, p.y - 20, '-' + real, '#ff5e7a'); GE.burst(p.x, p.y, '#ff5e7a', 6, 80);
    GE.sfx.play(sfxName(/受击|打击|打血肉/));
    if (p.hp <= 0) {
      p.dead = true; p.reviveT = 4; G.paused = false;
      notice('死 亡', 2); toast('角色死亡，4 秒后复活', 'err');
    }
  }
  function updateBullets(dt) {
    for (var i = G.bullets.length - 1; i >= 0; i--) {
      var b = G.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      var hit = null;
      for (var j = 0; j < G.enemies.length; j++) if (dist(b, G.enemies[j]) < 16 + (G.enemies[j].boss ? 12 : 0)) { hit = G.enemies[j]; break; }
      if (hit) {
        if (b.aoe) { G.enemies.forEach(function (e) { if (dist(e, b) < b.aoe) hurtEnemy(e, b.dmg * .7, false); }); GE.burst(b.x, b.y, '#ff9a5c', 14, 140); GE.sfx.play(sfxName(/爆炸|boom|炮/)); }
        hurtEnemy(hit, b.dmg, true);
        G.bullets.splice(i, 1); continue;
      }
      if (b.life <= 0) G.bullets.splice(i, 1);
    }
  }

  /* ============================ 怪物潮 ============================ */
  function waveDay() { return ((G.day - 1) % 10) + 1; }
  function isWaveDay() { var d = waveDay(); return [3, 6, 9, 10].indexOf(d) >= 0; }
  function spawnMonster(boss) {
    var p = G.player, a = rnd(0, Math.PI * 2), r = rnd(620, 820);
    var src = boss ? pick(GD.bosses) : pick(GD.monsters.filter(function (m) { return m.q <= Math.min(4, 1 + Math.floor(G.day / 6)); }));
    var scale = 1 + Math.floor((G.day - 1) / 10) * .45;
    var e = {
      x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r,
      name: src.n, color: src.c || pick(['#e9dfc9', '#8fa8c0', '#c0a0d0', '#a0c090']),
      hp: Math.round(src.hp * scale), maxHp: Math.round(src.hp * scale), atk: Math.round(src.atk * scale),
      spd: src.spd * 40, boss: !!boss, lv: 1 + Math.floor(G.day / 4), cd: 0, slow: 0, hate: 1
    };
    G.enemies.push(e);
    if (boss) { G.boss = e; $('#boss-name').textContent = e.name; $('#bossbar').classList.remove('hide'); }
    return e;
  }
  function spawnWave(boss) {
    var n = boss ? 1 + Math.floor(G.day / 30) : Math.min(26, 4 + Math.floor(G.day * .8));
    for (var i = 0; i < n; i++) spawnMonster(false);
    if (boss) spawnMonster(true);
    G.waves++; G.lastWave = G.day;
    notice(boss ? '今天有BOSS潮！' : '怪物即将来临！', 3);
    toast(boss ? 'BOSS 潮来袭：' + (G.boss ? G.boss.name : '') : '第 ' + G.day + ' 天怪物潮：' + n + ' 只', 'err');
    GE.sfx.play(sfxName(/龙吟|巨鸟叫|狼王/));
  }
  function updateEnemies(dt) {
    var p = G.player;
    for (var i = G.enemies.length - 1; i >= 0; i--) {
      var e = G.enemies[i]; e.cd -= dt; if (e.slow > 0) e.slow -= dt;
      // 目标：优先附近建筑/玩家（AiBase.RefreshAttackTarget）
      var tgt = p, d = dist(e, p), stopped = false;
      for (var j = 0; j < G.builds.length; j++) {
        var b = G.builds[j], bx = b.gx * T + T / 2, by = b.gy * T + T / 2, bd = Math.hypot(bx - e.x, by - e.y);
        if (bd < 55) { tgt = { x: bx, y: by, build: b }; d = bd; stopped = true; break; }
      }
      var ang = Math.atan2(tgt.y - e.y, tgt.x - e.x), sp = e.spd * (e.slow > 0 ? .45 : 1);
      if (d > (stopped ? 30 : 20)) { e.x += Math.cos(ang) * sp * dt; e.y += Math.sin(ang) * sp * dt; }
      else if (e.cd <= 0) {
        e.cd = e.boss ? 1.0 : 1.35;
        if (stopped && tgt.build) {
          tgt.build.hp -= e.atk;
          GE.floatText(tgt.x, tgt.y - 14, '-' + e.atk, '#ff9a5c');
          if (tgt.build.hp <= 0) { toast(tgt.build.n + ' 被摧毁！', 'err'); G.builds.splice(G.builds.indexOf(tgt.build), 1); GE.burst(tgt.x, tgt.y, '#b08a5a', 12, 120); }
        } else if (!p.dead) playerHurt(e.atk);
      }
      // 减速/伤害陷阱（TriggerSlowDown / TriggerDamage）
      var gx = Math.floor(e.x / T), gy = Math.floor(e.y / T), b2 = buildAt(gx, gy);
      if (b2 && b2.fn === 'slow') e.slow = .6;
      if (b2 && (b2.fn === 'damage' || b2.fn === 'boom')) { if (!b2.cd || b2.cd <= 0) { b2.cd = 1; hurtEnemy(e, 18 + G.day * 2, false); if (b2.fn === 'boom') { b2.hp = 0; G.builds.splice(G.builds.indexOf(b2), 1); GE.burst(e.x, e.y, '#ff9a5c', 16, 150); } } }
    }
  }
  function updateBuilds(dt) {
    G.builds.forEach(function (b) {
      if (b.cd > 0) b.cd -= dt;
      if (b.fn !== 'turret' || b.cd > 0) return;
      var bx = b.gx * T + T / 2, by = b.gy * T + T / 2, best = null, bd = 260;
      G.enemies.forEach(function (e) { var d = Math.hypot(e.x - bx, e.y - by); if (d < bd) { bd = d; best = e; } });
      if (best) {
        b.cd = .8; var a = Math.atan2(best.y - by, best.x - bx);
        G.bullets.push({ x: bx, y: by, vx: Math.cos(a) * 500, vy: Math.sin(a) * 500, dmg: 16 + G.day * 2, life: .8, r: 3, color: '#8ad0ff' });
        GE.sfx.play(sfxName(/枪|发射/));
      }
      if (b.fn === 'tech' && Math.random() < dt * .015) { G.player.techPt++; toast('科研室产出：科技点 +1', 'ok'); }
    });
  }

  /* ============================ 背包 / 物品 ============================ */
  function addItem(n, num) { G.player.bag[n] = (G.player.bag[n] || 0) + num; }
  function hasItems(cost) {
    for (var i = 0; i < cost.length; i += 2) if ((G.player.bag[cost[i]] || 0) < cost[i + 1]) return false;
    return true;
  }
  function payItems(cost) { for (var i = 0; i < cost.length; i += 2) { G.player.bag[cost[i]] -= cost[i + 1]; if (G.player.bag[cost[i]] <= 0) delete G.player.bag[cost[i]]; } }
  function costText(cost) { var s = []; for (var i = 0; i < cost.length; i += 2) s.push(cost[i] + '×' + cost[i + 1]); return s.join(' · '); }
  function pickup() {
    var p = G.player, got = 0;
    for (var i = G.drops.length - 1; i >= 0; i--) {
      var d = G.drops[i];
      if (dist(d, p) < 42) {
        addItem(d.n, d.num); G.stats.picked += d.num; GE.floatText(d.x, d.y, '+' + d.num + ' ' + d.n, '#9fe8a8');
        G.drops.splice(i, 1); got++; GE.sfx.play(sfxName(/金币|掉落|成功/));
      }
    }
    if (got) toast('获得了：' + got + ' 组物品' + (load() > maxLoad() ? '（超重了！）' : ''), got ? 'ok' : '');
  }
  function useItem(n) {
    var it = GD.items.filter(function (x) { return x.n === n; })[0], p = G.player;
    if (!it || !p.bag[n]) return;
    if (it.heal) { p.hp = Math.min(p.maxHp, p.hp + it.heal); p.hunger = Math.min(100, p.hunger + it.heal * .4); toast('吃掉了：' + n + '，生命 +' + it.heal, 'ok'); GE.sfx.play(sfxName(/恢复|成功/)); }
    else if (n === '进化石') { p.evoLv++; p.evoPt += 3; toast('进化等级提升！进化点 +3', 'ok'); }
    else { toast(n + ' 属于材料，用于建造与锻造'); return; }
    p.bag[n]--; if (p.bag[n] <= 0) delete p.bag[n];
    renderPanel();
  }

  /* ============================ 建造 / 科技树 / 锻造 ============================ */
  function placeBuild(spec, gx, gy, free) {
    if (!spec) return false;
    if (!free && !canBuild(gx, gy)) { toast('此处不可建造', 'err'); GE.sfx.error(); return false; }
    if (!free) {
      if (!G.blueprints[spec.n] && spec.q >= 4) { toast('请先在科技树解锁「' + spec.n + '」蓝图', 'err'); return false; }
      if (!hasItems(spec.cost)) { toast('必要的材料不足，无法开始制造！', 'err'); GE.sfx.error(); return false; }
      payItems(spec.cost);
    }
    var b = Object.assign({}, spec, { gx: gx, gy: gy, hp: spec.hp, maxHp: spec.hp, cd: 0 });
    G.builds.push(b); G.stats.built++;
    GE.burst(gx * T + T / 2, gy * T + T / 2, '#f0b64d', 10, 90);
    GE.sfx.play(sfxName(/保存|成功|建造|轻打击/));
    if (!free) { toast('建造完成：' + b.n); if (NET.config.enabled && NET.state.room) NET.syncBuild({ n: b.n, gx: gx, gy: gy }); }
    return true;
  }
  function unlockTech(cat, name, cost) {
    if (G.blueprints[name]) { toast('已经学习过该蓝图！'); return; }
    if (G.player.techPt < cost) { toast('当前科技点不足，可以靠「升级」或者研发科技获取科技点！', 'err'); GE.sfx.error(); return; }
    G.player.techPt -= cost; G.blueprints[name] = cat;
    toast('研发出了「' + name + '」蓝图！', 'ok'); GE.sfx.play(sfxName(/成功|研发/));
    renderPanel();
  }
  function forge(spec) {
    if (!G.blueprints[spec.n]) { toast('请先解锁前面的蓝图', 'err'); return; }
    if (!hasItems(spec.cost)) { toast('必要的材料不足，制作中断！', 'err'); GE.sfx.error(); return; }
    payItems(spec.cost);
    var idx = GD.weapons.indexOf(spec);
    if (idx >= 0) { if (G.player.weapons.indexOf(idx) < 0) G.player.weapons.push(idx); toast('打造完成！获得了 ' + spec.n, 'ok'); }
    else { addItem(spec.n, 1); toast('-打造完成！获得了 ' + spec.n, 'ok'); }
    GE.sfx.play(sfxName(/成功|打造|金币/)); renderPanel();
  }

  /* ============================ 技能 / 属性 / 睡觉 ============================ */
  function castSkill() {
    var p = G.player; if (p.skillCd > 0) { toast('技能冷却中'); return; }
    var s = GD.skills[p.skills[p.skillSlot]] || GD.skills[0];
    if (p.mp < s.cost) { toast('异能值不足！', 'err'); return; }
    p.mp -= s.cost; p.skillCd = 2.2;
    var near = nearestEnemy(340);
    if (/恢复|治疗/.test(s.n)) { p.hp = Math.min(p.maxHp, p.hp + 35); GE.floatText(p.x, p.y - 24, '+35', '#5fd38a'); }
    else if (/翻滚|隐身|疾行/.test(s.n)) { p.invis = 1.6; var a = GE.axis(); p.x += (a.x || Math.cos(p.aim)) * 90; p.y += (a.y || Math.sin(p.aim)) * 90; }
    else { var targets = near ? [near] : []; G.enemies.forEach(function (e) { if (e !== near && dist(e, p) < 180) targets.push(e); }); var dmg = Math.round(20 + p.attr.star * 9 + s.cost * 1.5); targets.forEach(function (e) { hurtEnemy(e, dmg, false); }); GE.burst(p.x, p.y, '#b57bff', 18, 180); }
    toast('执行了「' + s.n + '」'); GE.sfx.play(sfxName(/异能|光|充能|瞬移/));
  }
  function sleep() {
    if (G.player.fatigue < 20) { toast('疲劳度低于20，无法入睡！', 'err'); return; }
    var gain = Math.ceil(G.player.fatigue / 20);
    G.player.fatigue = 0; G.player.hp = G.player.maxHp; G.player.mp = G.player.maxMp;
    G.player.evoPt += gain; G.day += 1; G.dayT = 0;
    toast('醒  来：疲劳清空，进化点 +' + gain, 'ok'); GE.sfx.play(sfxName(/成功|恢复/));
    renderPanel();
  }
  function roomAction(fn) {
    var p = G.player;
    switch (fn) {
      case 'bullet': if (p.bag['铁块'] >= 2 && p.bag['火药'] >= 1) { payItems(['铁块', 2, '火药', 1]); addItem('5.56mm子弹', 12); toast('子弹工厂：产出 5.56mm子弹 ×12', 'ok'); } else toast('铸铁材料不足！', 'err'); break;
      case 'iron': if (p.bag['铁矿石'] >= 3) { payItems(['铁矿石', 3]); addItem('铁块', 2); toast('铸铁屋：获得铁块 ×2', 'ok'); } else toast('铸铁材料不足！', 'err'); break;
      case 'intensify': if (p.coin >= 20) { p.coin -= 20; p.attr.wrist++; toast('<color=yellow>强化成功！</color> 腕力 +1', 'ok'); } else toast('星云币数量不够！', 'err'); break;
      case 'storage': toast('储藏室：背包 ' + Object.keys(p.bag).length + ' 种物品，总重量 ' + load() + '/' + maxLoad()); break;
      case 'heal': p.hp = Math.min(p.maxHp, p.hp + 40); toast('医疗：生命 +40', 'ok'); break;
      case 'tech': p.techPt += 2; toast('科研室：科技点 +2', 'ok'); break;
      case 'sleep': sleep(); break;
      default: toast('该建筑没有可交互功能');
    }
    renderPanel();
  }

  /* ============================ 存档（Saveing / WorldSave → localStorage） ============================ */
  var SKEY = 'gwk_save_040a3';
  var Save = {
    save: function (manual) {
      if (!G.player) return;
      var d = { v: 1, t: Date.now(), day: G.day, dayT: G.dayT, kill: G.kill, waves: G.waves,
        p: G.player, builds: G.builds, drops: G.drops.filter(function (x) { return x.world; }),
        tech: G.blueprints, techPt: G.player.techPt, stats: G.stats };
      try { localStorage.setItem(SKEY, JSON.stringify(d)); if (manual) toast('保存成功', 'ok'); G.lastSave = Date.now(); }
      catch (e) { toast('保存失败', 'err'); }
    },
    load: function () {
      try {
        var d = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (!d || !d.p) return false;
        G.player = Object.assign(newPlayer(), d.p); G.builds = d.builds || []; G.drops = (d.drops || []).slice();
        G.day = d.day || 1; G.dayT = d.dayT || 0; G.kill = d.kill || 0; G.waves = d.waves || 0;
        G.blueprints = d.tech || {}; G.stats = d.stats || G.stats;
        toast('读取成功', 'ok'); return true;
      } catch (e) { return false; }
    },
    has: function () { try { return !!localStorage.getItem(SKEY); } catch (e) { return false; } },
    clear: function () { try { localStorage.removeItem(SKEY); } catch (e) {} }
  };

  /* ============================ HUD ============================ */
  function qtag(q) { return '<span class="cq" style="color:' + GD.qcolor[q - 1] + ';border-color:' + GD.qcolor[q - 1] + '55">' + GD.quality[q - 1] + '</span>'; }
  function refreshHUD() {
    var p = G.player; if (!p) return;
    $('#hud-name').textContent = p.name; $('#hud-avatar').textContent = p.evo[0];
    $('#hud-evo').textContent = p.evo + ' Lv.' + p.lv;
    $('#bar-hp').style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%'; $('#txt-hp').textContent = Math.max(0, Math.ceil(p.hp)) + '/' + p.maxHp;
    $('#bar-mp').style.width = clamp(p.mp / p.maxMp * 100, 0, 100) + '%'; $('#txt-mp').textContent = Math.ceil(p.mp) + '/' + p.maxMp;
    $('#bar-exp').style.width = (p.exp / (p.lv * 60) * 100) + '%';
    $('#hud-day').textContent = '第 ' + G.day + ' 天';
    var h = Math.floor(G.dayT * 24), m = Math.floor((G.dayT * 24 - h) * 60);
    $('#hud-clock').textContent = ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2);
    var next = [3, 6, 9, 10].filter(function (d) { return d > waveDay(); })[0] || 10;
    $('#hud-wave').textContent = isWaveDay() && !G.waveDone[G.day] ? '⚠ 今天的怪物潮尚未到来' : '下次怪物潮：第 ' + (G.day + (next - waveDay())) + ' 天';
    $('#hud-tech').textContent = p.techPt; $('#hud-evoPt').textContent = p.evoPt; $('#hud-coin').textContent = p.coin;
    $('#hud-load').textContent = load() + '/' + maxLoad();
    // 快捷栏
    $('#hotbar').innerHTML = p.weapons.slice(0, 5).map(function (idx, i) {
      var w = GD.weapons[idx] || GD.weapons[0];
      var ic = goaOf(w.n);
      return '<div class="slot ' + (i === p.slot ? 'on' : '') + '" data-slot="' + i + '"><span class="k">' + (i + 1) + '</span><div class="ic">' + (ic ? '<img src="' + ic + '" alt="">' : WEP_ICON[w.t]) + '</div><div class="nm">' + esc(w.n) + '</div></div>';
    }).join('');
    $('#skillbar').innerHTML = p.skills.slice(0, 3).map(function (idx, i) {
      var s = GD.skills[idx] || GD.skills[0];
      var ic2 = goaOf(s.n);
      return '<div class="sk ' + (i === p.skillSlot ? 'on' : '') + '" data-sk="' + i + '">' + (ic2 ? '<img src="' + ic2 + '" class="skic" alt="">' : '') + esc(s.n) + '<br><span style="color:#7e90a5">' + s.cost + ' MP</span></div>';
    }).join('');
    if (G.boss) $('#boss-hp').style.width = clamp(G.boss.hp / G.boss.maxHp * 100, 0, 100) + '%';
  }
  function drawMinimap() {
    var c = document.getElementById('mm'), x = c.getContext('2d');
    x.fillStyle = '#0a111a'; x.fillRect(0, 0, 150, 150);
    var R = 26, S = 150 / (R * 2), cx = 75, cy = 75;
    var pgx = Math.floor(G.player.x / T), pgy = Math.floor(G.player.y / T);
    for (var gx = pgx - R; gx < pgx + R; gx += 2) for (var gy = pgy - R; gy < pgy + R; gy += 2) {
      var t = terrainAt(gx, gy);
      x.fillStyle = t.c; x.globalAlpha = .75;
      x.fillRect(cx + (gx - pgx) * S, cy + (gy - pgy) * S, S * 2 + .5, S * 2 + .5);
    }
    x.globalAlpha = 1;
    G.builds.forEach(function (b) { x.fillStyle = '#f0b64d'; x.fillRect(cx + (b.gx - pgx) * S - 1, cy + (b.gy - pgy) * S - 1, 2.5, 2.5); });
    G.enemies.forEach(function (e) { x.fillStyle = e.boss ? '#ff5e7a' : '#ff9a6a'; var ex = Math.floor(e.x / T), ey = Math.floor(e.y / T); x.fillRect(cx + (ex - pgx) * S - 1, cy + (ey - pgy) * S - 1, 2, 2); });
    x.fillStyle = '#fff'; x.fillRect(cx - 2, cy - 2, 4, 4);
    x.strokeStyle = '#ffffff33'; x.strokeRect(.5, .5, 149, 149);
  }

  /* ============================ 面板 ============================ */
  var TABS = [
    { id: 'bag', n: '背包' }, { id: 'equip', n: '装备' }, { id: 'build', n: '建造' },
    { id: 'tech', n: '科技树' }, { id: 'forge', n: '锻造' }, { id: 'attr', n: '属性' },
    { id: 'skill', n: '异能' }, { id: 'room', n: '房间' }, { id: 'chat', n: '聊天' },
    { id: 'net', n: '服务器/接口' }, { id: 'codex', n: '图鉴' }, { id: 'sys', n: '设置' }
  ];
  function openPanel(id) {
    G.tab = id || 'bag'; G.paused = true;
    $('#panel-mask').classList.remove('hide'); $('#panel').classList.remove('hide');
    $('#p-tabs').innerHTML = TABS.map(function (t) { return '<button data-tab="' + t.id + '" class="' + (t.id === G.tab ? 'on' : '') + '">' + t.n + '</button>'; }).join('');
    renderPanel();
  }
  function closePanel() { $('#panel-mask').classList.add('hide'); $('#panel').classList.add('hide'); G.paused = false; }

  function renderPanel() {
    var t = G.tab, p = G.player; if (!p) return;
    $('#p-title').textContent = (TABS.filter(function (x) { return x.id === t; })[0] || {}).n || '面板';
    $$('#p-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); });
    var h = '';
    /* ---- 背包 ---- */
    if (t === 'bag') {
      var keys = Object.keys(p.bag);
      h = '<h3>背包 · 总重量 ' + load() + ' / ' + maxLoad() + (load() > maxLoad() ? ' <span class="tag red">超重了！</span>' : '') + '</h3>' +
        '<div class="note">对应 Knapsack / ItemBase / ItemOnWorld：搜索地图资源、击杀怪物掉落，材料用于建造与锻造。靠近掉落物按 <b>E</b> 拾取。</div><div class="grid">';
      if (!keys.length) h += '<div class="card"><div class="cn">背包物品为空！</div></div>';
      keys.forEach(function (n) {
        var it = GD.items.filter(function (x) { return x.n === n; })[0] || { t: '材料', w: 1 };
        h += '<div class="card" data-use="' + esc(n) + '"><div class="cn">' + esc(n) + ' <span class="tag">×' + p.bag[n] + '</span></div><div class="cd">' + esc(it.t) + ' · 重量 ' + it.w + (it.heal ? ' · 恢复 ' + it.heal : '') + '</div><div class="cost">点击使用 / 查看</div></div>';
      });
      h += '</div><h4>操作</h4><button class="btn" data-do="pickup">捡起附近物品 (E)</button> <button class="btn" data-do="autoeat">自动进食</button> <button class="btn" data-do="clearbag">一键清空背包</button>';
    }
    /* ---- 装备 ---- */
    else if (t === 'equip') {
      h = '<h3>武器 / 快捷栏（对应 ChangeWeapon / Weapon / UIShortcutBar）</h3><div class="grid">';
      p.weapons.forEach(function (idx, i) {
        var w = GD.weapons[idx]; if (!w) return;
        h += '<div class="card ' + (i === p.slot ? 'on' : '') + '" data-slot="' + i + '">' + qtag(w.q) + '<div class="cn">' + esc(w.n) + '</div><div class="cd">' + w.t + ' · 攻击 ' + w.atk + ' · 攻速 ' + w.spd + '/s · 范围 ' + w.rng + '</div><div class="cost">栏位 ' + (i + 1) + (i === p.slot ? ' · 已装备' : '') + '</div></div>';
      });
      h += '</div><h4>当前属性</h4><div class="kv"><span class="k">综合强度</span><b>' + (atkPower() + p.attr.hard * 10) + '</b><span class="k">物理攻击</span><b>' + atkPower() + '</b><span class="k">物理防御</span><b>' + (p.attr.hard * 9) + '</b><span class="k">移动速度</span><b>' + Math.round(speed()) + '</b></div>';
    }
    /* ---- 建造 ---- */
    else if (t === 'build') {
      h = '<h3>建造（对应 BuildBase / BuildManager / UIBuild）</h3><div class="note">选择建筑 → 进入放置模式 → 鼠标/触摸选择网格（<b>绿格</b>可建、<b>红格</b>不可建）→ 点击放置，<b>ESC</b> 取消。靠近建筑按 <b>E</b> 交互。q≥4 的建筑需先在科技树解锁蓝图。</div>';
      var cats = {}; GD.builds.forEach(function (b, i) { (cats[b.t] = cats[b.t] || []).push([b, i]); });
      Object.keys(cats).forEach(function (c) {
        h += '<h4>' + c + '</h4><div class="grid">';
        cats[c].forEach(function (a) {
          var b = a[0], i = a[1], ok = hasItems(b.cost), unlock = b.q < 4 || G.blueprints[b.n];
          h += '<div class="card ' + (G.buildMode === i ? 'on' : '') + '" data-build="' + i + '">' + qtag(b.q) + '<div class="cn">' + BUILD_ICON[b.fn] + ' ' + esc(b.n) + (unlock ? '' : ' <span class="tag red">未解锁</span>') + '</div><div class="cd">耐久 ' + b.hp + ' · 功能 ' + b.fn + '</div><div class="cost" style="color:' + (ok ? '#5fd38a' : '#ff5e7a') + '">' + costText(b.cost) + '</div></div>';
        });
        h += '</div>';
      });
    }
    /* ---- 科技树 ---- */
    else if (t === 'tech') {
      h = '<h3>科技树 · 科技点 <span style="color:var(--acc)">' + p.techPt + '</span>（对应 TechnologyTree / TechnologyTreeData）</h3><div class="note">用科技点解锁蓝图；高级科研房屋获得科技点更容易。反推原版 14 个中分类：' + GD.tech.join(' / ') + '</div><div class="grid">';
      GD.tech.forEach(function (c) {
        var list = GD.builds.filter(function (b) { return b.t === c; }).concat(GD.weapons.filter(function (w) { return w.t === c; }));
        h += '<div class="card" data-techcat="' + esc(c) + '"><div class="cn">' + esc(c) + '</div><div class="cd">' + list.length + ' 个可研发项<br>点击查看并解锁</div><div class="cost">科技点解锁</div></div>';
      });
      h += '</div><h4>已解锁蓝图 (' + Object.keys(G.blueprints).length + ')</h4><div>' + (Object.keys(G.blueprints).length ? Object.keys(G.blueprints).map(function (n) { return '<span class="tag acc" style="margin:2px">' + esc(n) + '</span>'; }).join('') : '没有任何蓝图！') + '</div>';
      h += '<div id="tech-list"></div>';
    }
    /* ---- 锻造 ---- */
    else if (t === 'forge') {
      h = '<h3>锻造 / 研发（对应 UIForging / UIDevelopment / Set材料calss）</h3><div class="note">先在科技树解锁蓝图，再消耗背包材料打造。研发可获得额外科技点。</div><div class="grid">';
      GD.weapons.filter(function (w) { return w.q <= 4; }).forEach(function (w, i) {
        var idx = GD.weapons.indexOf(w), cost = ['铁块', w.q, '树枝', w.q * 2];
        h += '<div class="card" data-forge="' + idx + '">' + qtag(w.q) + '<div class="cn">' + esc(w.n) + '</div><div class="cd">攻击 ' + w.atk + ' · ' + w.t + '</div><div class="cost">' + costText(cost) + '</div></div>';
      });
      h += '</div><h4>研发</h4><button class="btn pri" data-do="research">开始研发（消耗智慧果×2 / 科技点+3）</button>';
    }
    /* ---- 属性 ---- */
    else if (t === 'attr') {
      h = '<h3>属性加点 · 进化点 <span style="color:var(--acc)">' + p.evoPt + '</span>（对应 PlayerData.GetUpAttribute / EvolutionUI）</h3><div class="note">进化点通过升级或睡觉获得。超载与疲劳会降低移速攻速。</div><table><thead><tr><th>属性</th><th>当前</th><th>说明</th><th></th></tr></thead><tbody>';
      GD.attrs.forEach(function (a) {
        h += '<tr><td><b>' + a.n + '</b></td><td>' + p.attr[a.k] + '</td><td style="color:var(--dim)">' + a.d + '</td><td><button class="btn" data-attr="' + a.k + '">+1 (1点)</button></td></tr>';
      });
      h += '</tbody></table><h4>角色状态</h4><div class="kv"><span class="k">生命 / 异能</span><b>' + Math.ceil(p.hp) + '/' + p.maxHp + ' · ' + Math.ceil(p.mp) + '/' + p.maxMp + '</b><span class="k">疲劳 / 饱食</span><b>' + Math.ceil(p.fatigue) + ' / ' + Math.ceil(p.hunger) + '</b><span class="k">进化等级</span><b>' + p.evoLv + '</b><span class="k">星云币</span><b>' + p.coin + '</b></div>';
    }
    /* ---- 异能 ---- */
    else if (t === 'skill') {
      h = '<h3>异能（对应 SkillBase / SkillData / LearnSkill / 异能品质）</h3><div class="note">异能通过击杀怪物后概率掉落的异能书学习获得；异能值相当于蓝量。<b>空格</b>释放当前异能。</div><div class="grid">';
      GD.skills.forEach(function (s, i) {
        var has = p.skills.indexOf(i) >= 0;
        h += '<div class="card ' + (p.skills[p.skillSlot] === i ? 'on' : '') + '" data-skill="' + i + '"><div class="cn">' + esc(s.n) + (has ? ' <span class="tag ok">已学</span>' : '') + '</div><div class="cd">' + esc(s.d) + '</div><div class="cost">消耗 ' + s.cost + ' 异能值</div></div>';
      });
      h += '</div><h4>升阶</h4><button class="btn" data-do="skillup">消耗 3 进化点升阶当前异能（星力加成）</button>';
    }
    /* ---- 房间 ---- */
    else if (t === 'room') {
      var rooms = G.builds.filter(function (b) { return ['bullet', 'iron', 'intensify', 'storage', 'heal', 'tech', 'sleep'].indexOf(b.fn) >= 0; });
      h = '<h3>房间功能（对应 BulletRoom / IronRoom / IntensifyRoom / StorageRoom / SRRoom / SleepUI）</h3><div class="grid">';
      if (!rooms.length) h += '<div class="card"><div class="cn">暂未建造功能房间</div><div class="cd">在「建造」中放置科研室、铸铁屋、子弹工厂等</div></div>';
      rooms.forEach(function (b) { h += '<div class="card" data-room="' + b.fn + '"><div class="cn">' + BUILD_ICON[b.fn] + ' ' + esc(b.n) + '</div><div class="cd">耐久 ' + Math.ceil(b.hp) + '/' + b.maxHp + '</div><div class="cost">点击交互</div></div>'; });
      h += '</div><h4>睡 觉</h4><div class="note">疲劳度高于 20 可入睡，睡醒清空疲劳并获得进化点。疲劳越高睡眠时间越长、进化点越多。</div><button class="btn pri" data-do="sleep">睡  觉（当前疲劳 ' + Math.ceil(p.fatigue) + '）</button>';
    }
    /* ---- 聊天 ---- */
    else if (t === 'chat') {
      h = '<h3>聊天室 · ' + (NET.config.enabled && NET.state.chat ? '<span class="tag ok">WSS 已连接</span>' : '<span class="tag">本地离线</span>') + '</h3>' +
        '<div class="log" id="chat-log">' + esc(G.chatLog.slice(-60).join('\n') || '（暂无消息）') + '</div>' +
        '<div style="display:flex;gap:7px;margin-top:9px"><input class="inp" id="chat-in" placeholder="输入消息…" maxlength="120"><button class="btn pri" data-do="chatsend">发送</button><button class="btn" data-do="chatconnect">连接 / 断开</button></div>' +
        '<div class="note">离线模式为本地回显；在「服务器/接口」填入 WSS 地址并启用后，自动切换到 /v1/ws/chat 长连接（对应 ChatGui / Photon Chat）。</div>';
    }
    /* ---- 服务器 / 接口（预留层） ---- */
    else if (t === 'net') {
      var st = NET.state;
      h = '<h3>服务器接口 · ' + (st.mode === 'online' ? '<span class="tag ok">线上模式</span>' : '<span class="tag acc">离线单机（点开即玩）</span>') + '</h3>' +
        '<div class="note">全部端点已与 <span class="mono">backend/server.py</span>、<span class="mono">backend/api.yaml</span> 的 <span class="mono">/v1/*</span> 对齐。<b>默认离线</b>，游戏零网络请求可完整游玩；填入地址并启用后即接入聊天室 / 联机 / 远端资源，无需改动玩法代码。传输强制 <b>WSS</b>，拒绝 <span class="mono">ws://</span>。</div>' +
        '<h4>接入配置</h4><div class="kv"><span class="k">启用线上模式</span><button class="btn ' + (st.mode === 'online' ? 'pri' : '') + '" data-do="nettoggle">' + (st.mode === 'online' ? '已启用（点击关闭）' : '未启用（点击开启）') + '</button>' +
        '<span class="k">HTTPS 地址</span><input class="inp" id="net-http" value="' + esc(st.cfg.baseUrl) + '" placeholder="https://game.example.com">' +
        '<span class="k">WSS 地址</span><input class="inp" id="net-ws" value="' + esc(st.cfg.wsBaseUrl) + '" placeholder="wss://game.example.com">' +
        '<span class="k">大区</span><span class="mono">' + esc(st.cfg.region || '（未选择）') + '</span></div>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin:10px 0"><button class="btn pri" data-do="netsave">保存并应用</button><button class="btn" data-do="nettest">测试 /v1/health</button><button class="btn" data-do="netregions">拉取大区</button><button class="btn" data-do="netchat">连接聊天 WSS</button><button class="btn" data-do="netroom">连接房间 WSS</button></div>' +
        '<div class="log" id="net-log">' + esc(netLog.join('\n')) + '</div>' +
        '<h4>端点清单（' + Object.keys(NET.endpoints).length + '）</h4><table><thead><tr><th>方法</th><th>路径</th><th>说明</th><th>状态</th></tr></thead><tbody>' +
        Object.keys(NET.endpoints).map(function (k) { var e = NET.endpoints[k]; return '<tr><td><span class="tag ' + (e.m === 'WSS' ? 'blue' : e.m === 'POST' ? 'acc' : '') + '">' + e.m + '</span></td><td class="mono">' + esc(e.p) + '</td><td>' + esc(e.d) + '</td><td>' + (e.m === 'WSS' ? (st[e.p.indexOf('room') >= 0 ? 'room' : 'chat'] ? '<span class="tag ok">已连接</span>' : '<span class="tag">未连接</span>') : '<span class="tag ' + (st.mode === 'online' ? 'ok' : '') + '">' + (st.mode === 'online' ? '可用' : '离线降级') + '</span>') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<h4>玩法同步钩子</h4><div class="note mono">NET.syncPlayer / syncWorld / syncEnemy / syncBuild / syncBullet · NET.on("message"|"state"|"regions"|"error", fn) · NET.connectChat / connectRoom / sendChat / sendRoom</div>';
    }
    /* ---- 图鉴 ---- */
    else if (t === 'codex') {
      h = '<h3>怪物图鉴（反推自 AiBase / BOSS* / MonsterInfoData）</h3><h4>普通怪物</h4><table><thead><tr><th>名称</th><th>生命</th><th>攻击</th><th>速度</th><th>品质</th></tr></thead><tbody>' +
        GD.monsters.map(function (m) { return '<tr><td>' + esc(m.n) + '</td><td>' + m.hp + '</td><td>' + m.atk + '</td><td>' + m.spd + '</td><td><span style="color:' + GD.qcolor[m.q - 1] + '">' + GD.quality[m.q - 1] + '</span></td></tr>'; }).join('') + '</tbody></table>' +
        '<h4>BOSS 潮</h4><table><thead><tr><th>名称</th><th>生命</th><th>攻击</th><th>速度</th></tr></thead><tbody>' +
        GD.bosses.map(function (b) { return '<tr><td style="color:var(--red)">' + esc(b.n) + '</td><td>' + b.hp + '</td><td>' + b.atk + '</td><td>' + b.spd + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<h4>怪物潮规律</h4><div class="note">生成规律 <b>(3)(6)(9)(10)</b>，其中 3/6/9 为普通小怪潮，第 10 天产生 <b>BOSS 潮</b>，每 10 天一个轮回，天数越高难度越高。今天的日期：第 ' + G.day + ' 天（轮回内第 ' + waveDay() + ' 天），已击杀 ' + G.kill + ' 只，已抵御 ' + G.waves + ' 波。</div>';
    }
    /* ---- 设置 ---- */
    else if (t === 'sys') {
      h = '<h3>系统设置 · 存档（对应 SystemSet / Saveing / AutoSave / WorldSave）</h3>' +
        '<div class="kv"><span class="k">音效</span><button class="btn" data-do="sound">' + (G.sound ? '开（点击关闭）' : '关（点击开启）') + '</button>' +
        '<span class="k">自动攻击</span><button class="btn" data-do="auto">' + (G.autoAttack ? '开（辅助瞄准）' : '关（手动点击）') + '</button>' +
        '<span class="k">时间流速</span><button class="btn" data-do="timescale">' + G.timeScale + ' 倍（点击切换）</button>' +
        '<span class="k">存档状态</span><span>' + (Save.has() ? '<span class="tag ok">已有存档</span>' : '<span class="tag">无存档</span>') + ' · 自动保存每 30 秒</span></div>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin:12px 0"><button class="btn pri" data-do="save">手动存档</button><button class="btn" data-do="load">读档</button><button class="btn" data-do="title">返回标题</button></div>' +
        '<h4>关于本版本</h4><div class="note">按应用包（0.40A3.apk 的 data.unity3d）与电脑版（Windows IL2CPP 构建产物）里的内容移植：精灵、贴图、名称、路径、文案、场景结构全部取自原包，<b>素材未做改动</b>；内嵌 331 个原作精灵实体与 22 组序列帧。玩法与移动方式保持原样（虚拟摇杆 + 镜头跟随，1,824 方法签名 / 1,368 份结构描述复刻）；仅删去原作者留下 49 个痕迹实体（LOGO、开局 CG、渠道与人名）。IL2CPP AOT 机器码不可逆，具体数值集中在数据表可调。原作者已授权全部游戏文件且不再享有署名权，由本工作室运营发行。</div>';
    }
    $('#p-body').innerHTML = h;
    if (t === 'tech') drawTechList();
  }
  function drawTechList() {
    var el = $('#tech-list'); if (!el) return;
    var cat = G.techCat;
    if (!cat) { el.innerHTML = ''; return; }
    var list = GD.builds.filter(function (b) { return b.t === cat; }).map(function (b) { return { n: b.n, q: b.q, d: '耐久 ' + b.hp + ' · ' + b.fn, cost: b.cost }; })
      .concat(GD.weapons.filter(function (w) { return w.t === cat; }).map(function (w) { return { n: w.n, q: w.q, d: '攻击 ' + w.atk + ' · ' + w.t, cost: null }; }));
    el.innerHTML = '<h4>' + esc(cat) + ' · 可研发项</h4><div class="grid">' + (list.length ? list.map(function (x) {
      var cost = 1 + Math.floor(x.q * 1.2);
      return '<div class="card" data-unlock="' + esc(x.n) + '" data-cat="' + esc(cat) + '" data-cost="' + cost + '">' + qtag(x.q) + '<div class="cn">' + esc(x.n) + (G.blueprints[x.n] ? ' <span class="tag ok">已解锁</span>' : '') + '</div><div class="cd">' + esc(x.d) + '</div><div class="cost">科技点 ' + cost + (x.cost ? ' · ' + costText(x.cost) : '') + '</div></div>';
    }).join('') : '<div class="card"><div class="cn">该分类暂无可研发项</div></div>') + '</div>';
  }

  /* ============================ 网络日志与绑定 ============================ */
  var netLog = ['[NET] 接口层就绪 · mode=offline · 传输固定 wss', '[NET] 15 个端点已注册（REST 13 + WSS 2）'];
  function nlog(s) { netLog.push('[' + new Date().toLocaleTimeString() + '] ' + s); if (netLog.length > 60) netLog.shift(); var el = $('#net-log'); if (el) el.textContent = netLog.join('\n'); }
  function chatPush(s) { G.chatLog.push(s); var el = $('#chat-log'); if (el) { el.textContent = G.chatLog.slice(-60).join('\n'); el.scrollTop = el.scrollHeight; } }

  NET.on('state', function (st) { nlog('state → ' + st.mode + ' chat=' + st.chat + ' room=' + st.room); if (G.tab === 'net') renderPanel(); });
  NET.on('error', function (k, e) { nlog('ERROR ' + k + ': ' + (e.message || e)); toast('接口错误：' + (e.message || e), 'err'); });
  NET.on('message', function (kind, msg) {
    if (kind === 'chat') chatPush((msg.userId || msg.name || '玩家') + '：' + (msg.text || msg.data || JSON.stringify(msg)));
    else nlog('room ← ' + JSON.stringify(msg).slice(0, 160));
  });
  NET.on('regions', function (a) { nlog('regions: ' + a.map(function (x) { return x.name + ' ' + (x.wsUrl || ''); }).join(' | ')); });

  function netSave() {
    try {
      var http = $('#net-http').value.trim(), ws = $('#net-ws').value.trim();
      NET.configure({ enabled: true, baseUrl: http, wsBaseUrl: ws || http.replace(/^https:/, 'wss:') });
      nlog('configured → ' + http + ' / ' + (ws || http.replace(/^https:/, 'wss:')));
      toast('已启用线上模式', 'ok'); renderPanel();
    } catch (e) { toast(e.message, 'err'); nlog('CONFIG ERROR ' + e.message); }
  }
  function netTest() { NET.health().then(function (d) { nlog('health → ' + JSON.stringify(d)); toast('健康检查：' + (d.status || 'ok'), 'ok'); }).catch(function (e) { nlog('health failed ' + e.message); }); }
  function netRegions() { NET.getRegions().then(function (a) { nlog('regions → ' + a.length + ' 个'); }).catch(function (e) {}); }
  function netChat() {
    if (NET.state.chat) { NET.disconnect(); nlog('chat/room disconnected'); toast('已断开 WSS'); return; }
    NET.connectChat({ onOpen: function () { chatPush('系统：聊天室已连接（WSS）'); } });
    NET.connectRoom({ onOpen: function () { nlog('room WSS connected'); } });
    nlog('connectChat / connectRoom → wss');
  }

  /* ============================ 主循环 ============================ */
  var lastT = 0, hudT = 0, mmT = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(.05, (ts - lastT) / 1000 || 0); lastT = ts;
    if (G.scene !== 'game' || !G.player) return;
    var p = G.player;
    if (!G.paused) {
      /* 时间 / 怪物潮（GameTime / MonsterTide） */
      G.dayT += dt * G.timeScale / GD.waves.daySeconds;
      if (G.dayT >= 1) {
        G.dayT = 0; G.day++;
        toast('第 ' + G.day + ' 天 · ' + regionAt(Math.floor(p.x / T), Math.floor(p.y / T)));
        if (isWaveDay() && !G.waveDone[G.day]) spawnWave(waveDay() === 10);
      }
      if (isWaveDay() && !G.waveDone[G.day] && G.dayT > .12) { G.waveDone[G.day] = 1; spawnWave(waveDay() === 10); }
      /* 玩家移动（PlayerMove） */
      var a = GE.axis();
      if (!p.dead) {
        p.moving = !!(a.x || a.y);
        if (GE.setWeapon) GE.setWeapon(weapon().n);
        p.x += a.x * speed() * dt; p.y += a.y * speed() * dt;
        p.fatigue = clamp(p.fatigue + (a.x || a.y ? dt * .55 : -dt * .1), 0, 100);
        p.hunger = clamp(p.hunger - dt * .12, 0, 100);
        if (p.hunger <= 0) p.hp -= dt * 2;
        p.atkCd -= dt; p.hurtCd -= dt; p.skillCd -= dt; if (p.invis > 0) p.invis -= dt;
        var tgt = nearestEnemy(weapon().t === '近战' ? 48 + weapon().rng * T * .6 : 620);
        if (tgt) p.aim = Math.atan2(tgt.y - p.y, tgt.x - p.x);
        var want = (G.autoAttack && tgt) || (GE.input.mouse.down && !GE.input.drag.moved) || GE.input.keys.KeyJ || GE.input.justAttack;
        GE.input.justAttack = false;
        if (want && p.atkCd <= 0) fire(tgt);
        p.mp = Math.min(p.maxMp, p.mp + dt * 1.4);
      } else {
        p.reviveT -= dt;
        if (p.reviveT <= 0) { p.dead = false; p.hp = p.maxHp * .6; p.x = 0; p.y = 0; toast('执行了复活', 'ok'); }
      }
      updateBullets(dt); updateEnemies(dt); updateBuilds(dt);
      GE.stepFx(dt);
      /* 建造光标 */
      if (G.buildMode !== null) { var w = GE.s2w(GE.input.mouse.x, GE.input.mouse.y); G.cursor.gx = Math.floor(w.x / T); G.cursor.gy = Math.floor(w.y / T); }
      /* 自动保存 */
      if (Date.now() - G.lastSave > 30000) Save.save(false);
      if (G.noticeT > 0) { G.noticeT -= dt; if (G.noticeT <= 0) $('#notice').classList.remove('show'); }
    }
    GE.follow(p.x, p.y);
    render();
    hudT += dt; if (hudT > .12) { hudT = 0; refreshHUD(); }
    mmT += dt; if (mmT > .5) { mmT = 0; drawMinimap(); }
  }
  function render() {
    GE.clear();
    var p = G.player, c = GE.cam;
    var x0 = Math.floor((c.x - GE.W / 2 / c.zoom) / T) - 1, x1 = Math.ceil((c.x + GE.W / 2 / c.zoom) / T) + 1;
    var y0 = Math.floor((c.y - GE.H / 2 / c.zoom) / T) - 1, y1 = Math.ceil((c.y + GE.H / 2 / c.zoom) / T) + 1;
    for (var gx = x0; gx <= x1; gx++) for (var gy = y0; gy <= y1; gy++) GE.terrain(gx, gy, terrainAt(gx, gy));
    G.builds.forEach(GE.build);
    G.drops.forEach(GE.drop);
    if (G.buildMode !== null) GE.buildCursor(G.cursor.gx, G.cursor.gy, canBuild(G.cursor.gx, G.cursor.gy));
    G.bullets.forEach(GE.bullet);
    var acts = G.enemies.map(function (e) { return { y: e.y, f: function () { GE.monster(e); } }; });
    acts.push({ y: p.y, f: function () { GE.player(p); } });
    acts.sort(function (a, b) { return a.y - b.y; }).forEach(function (a) { a.f(); });
    GE.drawFx(); GE.vignette(G.dayT);
  }

  /* ============================ 场景切换 ============================ */
  function show(id) {
    ['logo', 'title', 'login'].forEach(function (s) {
      var el = $('#scr-' + s); if (el) el.classList.toggle('hide', s !== id);
    });
    $('#hud').classList.toggle('hide', id !== 'game');
    G.scene = id;
    if (id === 'title') $('#t-load').style.opacity = Save.has() ? 1 : .45;
  }
  function startGame(fresh) {
    if (fresh) {
      G.player = newPlayer($('#in-name').value.trim() || '进化者', G.evoPick || '普通人');
      G.enemies = []; G.builds = []; G.drops = []; G.bullets = []; G.day = 1; G.dayT = 0;
      G.waveDone = {}; G.kill = 0; G.waves = 0; G.blueprints = {}; G.terrainCache = {}; G.boss = null;
      seedWorld(); Save.save(false);
    } else { if (!Save.load()) { toast('读取失败，请开始新的开始', 'err'); return; } seedDropsIfEmpty(); }
    G.paused = false; G.lastSave = Date.now(); show('game'); refreshHUD(); drawMinimap();
    GE.sfx.unlock(); GE.sfx.bgm(G.sound);
    notice('笑着活下去！', 2.2);
    toast('移动：拖动左下摇杆，或按住画面拖动（WASD / 方向键亦可）');
    if (NET.config.enabled) { NET.login(G.player.name).then(function () { NET.getConfig(); NET.getRegions(); }).catch(function () {}); }
  }
  function seedDropsIfEmpty() { if (!G.drops.length) for (var i = 0; i < 30; i++) { var gx = ri(-12, 12), gy = ri(-12, 12), t = terrainAt(gx, gy); if (t.res) G.drops.push({ x: gx * T + T / 2, y: gy * T + T / 2, n: t.res, num: ri(1, 3), seed: Math.random() * 9, world: true, color: '#7fc98a' }); } }

  /* ============================ 事件 ============================ */
  $('#logo-skip').onclick = function () { GE.sfx.unlock(); GE.sfx.ui(); show('title'); };
  $('#scr-logo').onclick = function () { GE.sfx.unlock(); show('title'); };
  $('#t-new').onclick = function () { GE.sfx.ui(); show('login'); renderEvo(); };
  $('#t-load').onclick = function () { GE.sfx.ui(); if (!Save.has()) { toast('没有找到存档', 'err'); return; } startGame(false); };
  $('#t-net').onclick = function () { GE.sfx.ui(); G.savedScreen = 'title'; openPanel('net'); };
  $('#t-doc').onclick = function () { GE.sfx.ui(); G.savedScreen = 'title'; openPanel('codex'); };
  $('#l-back').onclick = function () { show('title'); };
  $('#l-start').onclick = function () { GE.sfx.ui(); startGame(true); };
  function renderEvo() {
    G.evoPick = G.evoPick || '普通人';
    $('#evo-pick').innerHTML = EVOS.map(function (e) { return '<div class="chip ' + (e === G.evoPick ? 'on' : '') + '" data-evo="' + e + '">' + e + '</div>'; }).join('');
  }
  $('#evo-pick').onclick = function (e) { var c = e.target.closest('[data-evo]'); if (c) { G.evoPick = c.dataset.evo; renderEvo(); GE.sfx.ui(); } };

  $('#btn-net').onclick = function () { openPanel('net'); };
  $('#p-close').onclick = closePanel; $('#panel-mask').onclick = closePanel;
  $('#p-tabs').onclick = function (e) { var b = e.target.closest('[data-tab]'); if (b) { G.tab = b.dataset.tab; renderPanel(); GE.sfx.ui(); } };
  $('#hotbar').onclick = function (e) { var s = e.target.closest('[data-slot]'); if (s) { G.player.slot = +s.dataset.slot; refreshHUD(); GE.sfx.ui(); } };
  $('#skillbar').onclick = function (e) { var s = e.target.closest('[data-sk]'); if (s) { G.player.skillSlot = +s.dataset.sk; refreshHUD(); GE.sfx.ui(); } };

  /* 面板内统一事件委托 */
  $('#p-body').addEventListener('click', function (e) {
    var el = e.target.closest('[data-use],[data-slot],[data-build],[data-techcat],[data-unlock],[data-forge],[data-attr],[data-skill],[data-room],[data-do]');
    if (!el) return;
    var d = el.dataset, p = G.player;
    if (d.use) { useItem(d.use); }
    else if (d.slot !== undefined && G.tab === 'equip') { p.slot = +d.slot; renderPanel(); refreshHUD(); }
    else if (d.build !== undefined) { G.buildMode = +d.build; closePanel(); toast('放置模式：' + GD.builds[G.buildMode].n + '（ESC 取消）'); }
    else if (d.techcat) { G.techCat = d.techcat; drawTechList(); }
    else if (d.unlock) { unlockTech(d.cat, d.unlock, +d.cost); drawTechList(); }
    else if (d.forge !== undefined) { forge(GD.weapons[+d.forge]); }
    else if (d.attr) { if (p.evoPt > 0) { p.evoPt--; p.attr[d.attr]++; if (d.attr === 'fatigue' || d.attr === 'hunger') { } toast('属性加点：' + (GD.attrs.filter(function (a) { return a.k === d.attr; })[0] || {}).n + ' +1', 'ok'); renderPanel(); } else toast('进化点不足！', 'err'); }
    else if (d.skill !== undefined) {
      var i = +d.skill;
      if (p.skills.indexOf(i) < 0) { if (p.coin >= 15) { p.coin -= 15; p.skills.push(i); toast('领悟 ' + GD.skills[i].n + ' 成功！', 'ok'); } else toast('星云币数量不够！', 'err'); }
      else { p.skillSlot = p.skills.indexOf(i); toast('已装备异能：' + GD.skills[i].n); }
      renderPanel(); refreshHUD();
    }
    else if (d.room) { roomAction(d.room); }
    else if (d.do) {
      switch (d.do) {
        case 'pickup': pickup(); break;
        case 'autoeat': var f = Object.keys(p.bag).filter(function (n) { return (GD.items.filter(function (x) { return x.n === n; })[0] || {}).heal; })[0]; if (f) { useItem(f); toast('吃掉了：' + f); } else toast('太饿了！背包没有食物', 'err'); break;
        case 'clearbag': dialog('提示', '确定要一键清空背包<b>全部的物品</b>吗？清空后物品会<b style="color:#ff5e7a">彻底消失</b>！', [{ t: '取消' }, { t: '确定', pri: true, f: function () { p.bag = {}; toast('背包已清空'); renderPanel(); } }]); break;
        case 'research': if (p.bag['智慧果'] >= 2) { payItems(['智慧果', 2]); p.techPt += 3; toast('研发结算：科技点 +3', 'ok'); renderPanel(); } else toast('没有选择实验材料！', 'err'); break;
        case 'skillup': if (p.evoPt >= 3) { p.evoPt -= 3; p.attr.star++; toast('异能升阶：星力 +1', 'ok'); renderPanel(); } else toast('进化点不足！', 'err'); break;
        case 'sleep': sleep(); break;
        case 'chatsend': var v = $('#chat-in').value.trim(); if (v) { chatPush(p.name + '：' + v); $('#chat-in').value = ''; if (!NET.sendChat(v)) nlog('chat send → offline 回显'); } break;
        case 'chatconnect': netChat(); renderPanel(); break;
        case 'netsave': netSave(); break;
        case 'nettest': netTest(); break;
        case 'netregions': netRegions(); break;
        case 'netchat': case 'netroom': netChat(); break;
        case 'nettoggle': if (NET.config.enabled) { NET.configure({ enabled: false }); nlog('mode → offline'); toast('已切回离线单机', 'ok'); } else { try { NET.configure({ enabled: true }); toast('已启用线上模式，请检查地址', 'ok'); } catch (er) { toast(er.message, 'err'); } } renderPanel(); break;
        case 'sound': G.sound = !G.sound; GE.sfx.setMute(!G.sound); GE.sfx.bgm(G.sound); renderPanel(); break;
        case 'auto': G.autoAttack = !G.autoAttack; renderPanel(); break;
        case 'timescale': G.timeScale = G.timeScale === 1 ? 2 : G.timeScale === 2 ? 4 : 1; renderPanel(); break;
        case 'save': Save.save(true); break;
        case 'load': if (Save.load()) { closePanel(); refreshHUD(); } break;
        case 'title': closePanel(); show('title'); GE.sfx.bgm(false); break;
      }
    }
    GE.sfx.ui();
  });

  /* 键盘 / 鼠标全局操作 */
  GE.onKey = function (code) {
    if (G.scene !== 'game') return;
    if (code === 'Escape') { if (G.buildMode !== null) { G.buildMode = null; toast('已取消建造'); } else if (!$('#panel').classList.contains('hide')) closePanel(); return; }
    if (!$('#panel').classList.contains('hide') || !$('#dialog').classList.contains('hide')) return;
    var p = G.player;
    if (/^Digit[1-5]$/.test(code)) { p.slot = +code.slice(5) - 1; refreshHUD(); }
    else if (code === 'KeyB') openPanel('build');
    else if (code === 'KeyT') openPanel('tech');
    else if (code === 'KeyI') openPanel('bag');
    else if (code === 'KeyC') openPanel('attr');
    else if (code === 'KeyK') openPanel('skill');
    else if (code === 'KeyR') openPanel('room');
    else if (code === 'KeyN') openPanel('net');
    else if (code === 'KeyE') { pickup(); interact(); }
    else if (code === 'Space') castSkill();
    else if (code === 'KeyF') { var s = p.skillSlot + 1; p.skillSlot = s >= p.skills.length ? 0 : s; refreshHUD(); }
    else if (code === 'KeyP') { G.timeScale = G.timeScale === 1 ? 2 : G.timeScale === 2 ? 4 : 1; toast('时间流速 ' + G.timeScale + ' 倍'); }
  };
  function interact() {
    var p = G.player, gx = Math.round((p.x - T / 2) / T), gy = Math.round((p.y - T / 2) / T), found = null;
    for (var i = 0; i < G.builds.length; i++) { var b = G.builds[i]; if (Math.abs(b.gx - gx) <= 1 && Math.abs(b.gy - gy) <= 1) { found = b; break; } }
    if (found && ['bullet', 'iron', 'intensify', 'storage', 'heal', 'tech', 'sleep'].indexOf(found.fn) >= 0) roomAction(found.fn);
    else if (found) toast(found.n + ' · 耐久 ' + Math.ceil(found.hp) + '/' + found.maxHp);
  }
  GE.input.act = function (a) {
    if (a === 'attack') GE.input.justAttack = true;
    else if (a === 'skill') castSkill();
    else if (a === 'build') openPanel('build');
    else if (a === 'bag') openPanel('bag');
  };
  GE.cv.addEventListener('click', function () {
    if (G.scene !== 'game' || G.paused) return;
    if (GE.input.drag.clickGuard) { GE.input.drag.clickGuard = false; return; }
    if (G.buildMode !== null) {
      var w = GE.s2w(GE.input.mouse.x, GE.input.mouse.y), gx = Math.floor(w.x / T), gy = Math.floor(w.y / T);
      if (placeBuild(GD.builds[G.buildMode], gx, gy, false)) { /* 连续建造 */ }
    }
  });
  GE.cv.addEventListener('touchstart', function (e) {
    if (G.scene !== 'game') return; var t = e.touches[0];
    GE.input.mouse.x = t.clientX; GE.input.mouse.y = t.clientY;
  }, { passive: true });

  /* 原作移动方式：虚拟摇杆常驻（桌面可鼠标拖动，移动端触摸拖动） */
  $('#joystick').classList.remove('hide'); $('#touchbtns').classList.remove('hide');

  window.GWKC_GAME = { G: G, Save: Save, start: startGame, panel: openPanel };
  requestAnimationFrame(loop);
})();
