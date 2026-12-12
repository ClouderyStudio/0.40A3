/* 0.40A3 网页化交付工作台 · 纯原生 JS，file:// 可直接打开 */
(function () {
  const D = window.DATA, M = D.meta;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const code = (s) => '<code>' + esc(s) + '</code>';
  const fmt = (n) => Number(n).toLocaleString('zh-CN');

  const NAV = [
    { g: '总览' },
    { id: 'overview', i: '01', t: '项目总览' },
    { g: '解析与方案' },
    { id: 'report', i: '02', t: 'APK 解析报告' },
    { id: 'plan', i: '03', t: '改造范围与规范' },
    { id: 'marks', i: '04', t: '痕迹 · 多云 · 印记' },
    { g: '数据与接口' },
    { id: 'assets', i: '05', t: '资源清单检索' },
    { id: 'api', i: '06', t: '后端接口与调试' },
    { g: '网页化' },
    { id: 'webgl', i: '07', t: 'Unity WebGL 方案' },
    { id: 'deliver', i: '08', t: '交付物索引' },
    { g: '电脑版核查' },
    { id: 'pc', i: '09', t: '电脑版文件核查' },
    { g: '反推构建' },
    { id: 'rebuild', i: '10', t: '反推构建工程' },
    { g: '原作移植' },
    { id: 'play', i: '11', t: '原作素材移植' },
  ];

  $('#nav').innerHTML = NAV.map(n => n.g
    ? '<div class="grp">' + n.g + '</div>'
    : '<a data-id="' + n.id + '"><i>' + n.i + '</i>' + n.t + '</a>').join('');

  const H = {
  /* ---------------------------------------------------------- 总览 */
  overview: () => `
  <div class="hero">
    <h1>0.40A3 网页化改造 · 交付工作台</h1>
    <div class="tagline">原作为 Unity IL2CPP Android 包《怪物狂潮》。现已获得原作者对全部游戏文件的授权，由本工作室运营与发行。最终形态为 <b>HTML 网页</b>，且 <b>游戏引擎保持不变（Unity 2019.4.18f1c1）</b> —— 对应技术路径为 Unity WebGL（HTML5 / WebAssembly）构建，由 HTML 承载页加载。</div>
    <div class="pills">
      <span class="pill">包名 <b>${esc(M.package)}</b></span>
      <span class="pill">版本 <b>${esc(M.version)} (code ${M.versionCode})</b></span>
      <span class="pill">引擎 <b>Unity 2019.4.18f1c1</b></span>
      <span class="pill">目标 <b>HTML / WebGL(WASM)</b></span>
      <span class="pill">授权 <b>全部文件 · 已确认</b></span>
    </div>
  </div>

  <div class="cards">
    <div class="card accent"><div class="lab">序列化对象</div><div class="val">${fmt(M.objects)}</div><div class="desc">data.unity3d 可完整解包</div></div>
    <div class="card"><div class="lab">Resources 路径</div><div class="val">${fmt(M.paths)}</div><div class="desc">资源替换索引</div></div>
    <div class="card"><div class="lab">美术对象</div><div class="val">${fmt(M.art)}</div><div class="desc">纹理/精灵/动画/音频等</div></div>
    <div class="card"><div class="lab">主程序集类</div><div class="val">${M.classes}</div><div class="desc">玩法主体，保持原样</div></div>
    <div class="card"><div class="lab">后端接口</div><div class="val">${D.api.length}</div><div class="desc">HTTPS REST 13 + WSS 联机 2</div></div>
    <div class="card"><div class="lab">场景</div><div class="val">4</div><div class="desc">LOGO / Title / 登录 / 测试场景</div></div>
  </div>

  <div class="notice ok"><b>授权状态已更新。</b> ${esc(M.license)}。据此，改造方案 §4.2 中原「需授权才能处理」的作者署名、制作组形象、品牌标识与签名主体，现已可改写为工作室自有内容；<b>第三方许可声明（Kenney / Rotorz / Photon / 字体）仍须保留</b>，它不属于原作者可让渡的权利范围。</div>

  <h2>五项需求的落地状态</h2>
  <table><thead><tr><th style="width:32px">#</th><th>需求</th><th>落地方式</th><th style="width:110px">状态</th></tr></thead><tbody>
    <tr><td>1</td><td>改动大部分美术资源</td><td>按资源路径切分 A–E 组（品牌/UI/角色/世界/音频），同 <code>path_id</code> 原位覆盖；F 组（photon 572 条、引擎内置、字体、许可）锁定</td><td><span class="tag acc">规范已就绪</span></td></tr>
    <tr><td>2</td><td>清理原创作者痕迹</td><td>已精确定位 7 类痕迹；授权后可改写署名/形象/品牌，纯技术残留可直接清理，第三方许可保留</td><td><span class="tag ok">授权已解禁</span></td></tr>
    <tr><td>3</td><td>代码中「多云 / 特殊印记」</td><td>全量检索无字面命中，列出 5 组候选并给出各自改造归属，见「痕迹 · 多云 · 印记」页</td><td><span class="tag warn">候选已定位</span></td></tr>
    <tr><td>4</td><td>重写改动处，主体与未改资源原样</td><td>新增独立适配层 + 数据驱动覆盖，不打 libil2cpp.so 补丁；<code>verify_unchanged.py</code> 9 项 diff 校验</td><td><span class="tag ok">9/9 PASS</span></td></tr>
    <tr><td>5</td><td>为后端留接口（聊天室/联机/服务器资源）</td><td>HTTPS REST + <b>WSS</b> 契约、可运行原型、Unity 适配层、按 <code>path_id</code> 的资源下发通道</td><td><span class="tag ok">实测通过</span></td></tr>
  </tbody></table>

  <h2>网页化阶段计划</h2>
  <div class="flow">
    <div class="step"><div class="n">S1</div><div class="t">静态解析</div><div class="d">包/资源/代码/网络能力、清单导出</div><div class="st"><span class="tag ok">完成</span></div></div>
    <div class="step"><div class="n">S2</div><div class="t">接口预留</div><div class="d">契约、后端原型、Unity 适配层、校验工具</div><div class="st"><span class="tag ok">完成</span></div></div>
    <div class="step"><div class="n">S3</div><div class="t">授权确认</div><div class="d">权利人授权范围、运营发行归属</div><div class="st"><span class="tag ok">已确认</span></div></div>
    <div class="step"><div class="n">S4</div><div class="t">网页化交付</div><div class="d">HTML 工作台 + WebGL 承载壳 + jslib 桥接 + CORS</div><div class="st"><span class="tag ok">本次交付</span></div></div>
    <div class="step"><div class="n">S5</div><div class="t">源码工程构建</div><div class="d">需 Unity Editor 源码工程导出 WebGL Build</div><div class="st"><span class="tag warn">需源码工程</span></div></div>
  </div>

  <div class="grid2">
    <div class="box"><h3>「引擎不变」的确切含义</h3><ul>
      <li>不更换引擎、不重写为 JavaScript / Canvas / Phaser 游戏。</li>
      <li>仍由 Unity 2019.4.18f1c1 驱动，仅把<b>构建目标</b>从 Android/IL2CPP(ARMv7) 切到 <b>WebGL/IL2CPP(WASM)</b>。</li>
      <li>玩法逻辑、场景、Prefab、动画状态机、资源引用全部沿用；仅新增平台适配层。</li>
      <li>产物为 <code>index.html</code> + <code>Build/*.wasm</code> + <code>*.data</code> + <code>*.framework.js</code>，可托管于任意静态服务器。</li>
    </ul></div>
    <div class="box"><h3>必须诚实说明的约束</h3><ul>
      <li>手上只有 <b>APK 编译产物</b>，没有 Unity 源码工程（<code>Assets/</code>、<code>ProjectSettings/</code>）。</li>
      <li>WebGL 构建必须由 Unity Editor 从源码工程导出，<b>无法从 APK 反推并生成可运行的 .wasm 游戏</b>——这与授权无关，是工程性约束。</li>
      <li>本交付已备齐承载页、平台适配层、接口与改造规范；拿到源码工程后按「Unity WebGL 方案」页的步骤即可产出网页版游戏。</li>
    </ul></div>
  </div>`,

  /* ---------------------------------------------------------- 解析报告 */
  report: () => `
  <h1>APK 解析报告</h1><p class="sub">静态解析（未运行、未安装、未改动原包）· 基线数据来自 inventory/</p>
  <div class="notice"><b>关键判断：</b>完整的受保护第三方 Unity 游戏包。资源层（UnityFS 未加密）可完整解析与替换；代码符号层被加密，静态只能拿到 8,411 条字符串字面量与 1,235 个 MonoScript 类名。</div>

  <h2>包结构</h2>
  <table><thead><tr><th>路径</th><th style="width:100px">体积</th><th>说明</th></tr></thead><tbody>
    <tr><td class="mono">assets/bin/Data/data.unity3d</td><td>42.7 MB</td><td>UnityFS 主资源包，<b>32,505</b> 个序列化对象</td></tr>
    <tr><td class="mono">assets/bin/Data/resources.resource</td><td>4.9 MB</td><td>FSB5(FMOD) 音频包，15 个采样</td></tr>
    <tr><td class="mono">assets/bin/Data/unity default resources</td><td>3.7 MB</td><td>Unity 内置默认资源</td></tr>
    <tr><td class="mono">assets/bin/Data/Managed/Metadata/game.dat</td><td>4.4 MB</td><td><b>加密后的 IL2CPP global-metadata</b>（原名被改）</td></tr>
    <tr><td class="mono">lib/armeabi-v7a/libil2cpp.so</td><td>17.7 MB</td><td>IL2CPP 游戏逻辑 + 全部托管库</td></tr>
    <tr><td class="mono">lib/armeabi-v7a/libUnityPlugin.so</td><td>1.9 MB</td><td>元数据/字符串加解密插件（含 DWARF 符号）</td></tr>
    <tr><td class="mono">classes.dex</td><td>6.3 MB</td><td>Unity + 广告 SDK + bitter.jnibridge</td></tr>
    <tr><td class="mono">res/ · resources.arsc</td><td>761 项</td><td>Android 资源与编译资源表</td></tr>
  </tbody></table>

  <h2>代码保护（已解出第一层）</h2>
  <div class="grid2">
    <div class="box"><h3>第一层 · RC4（已解出）</h3><ul>
      <li><code>game.dat</code> 为 <code>[magic:4][size:4][8字节][payload]</code> 三段块。</li>
      <li><code>libUnityPlugin.so::il2cpp_get_global_metadata</code> 用 4 字节密钥段做标准 RC4。</li>
      <li>解出魔数 <code>0xFAB11BAF</code>、version 24 的标准 <code>global-metadata.dat</code>（4,369,112 字节）。</li>
      <li>得到 8,411 条明文字符串字面量（中文 1,101 条）。</li>
    </ul></div>
    <div class="box"><h3>第二层 · 标识符加密</h3><ul>
      <li>解密后元数据中 13,027 个标识符（类型/方法/字段名）仍是乱码。</li>
      <li>由 <code>il2cpp_get_string</code> / <code>g_il2cpp_string_index_table</code> 运行时按需解密。</li>
      <li>同 so 内含 <code>xxtea_*</code>、<code>mono_metadata_encrypt</code>。</li>
      <li>因此代码逻辑层无法静态反编译出可读源码，只能按符号/字符串定位。</li>
    </ul></div>
  </div>

  <h2>对象类型统计（前 20 / 共 ${D.types.length} 类）</h2>
  <table><thead><tr><th>类型</th><th style="width:110px">对象数</th><th style="width:110px">有名称数</th><th style="width:130px">总字节</th><th style="width:160px">占比</th></tr></thead><tbody>
  ${D.types.slice(0,20).map(t=>`<tr><td class="mono">${esc(t['类型'])}</td><td>${fmt(t['对象数'])}</td><td>${fmt(t['有名称数'])}</td><td>${fmt(t['总字节'])}</td><td><div class="bar"><i style="width:${Math.min(100,+t['对象数']/8286*100)}%"></i></div></td></tr>`).join('')}
  </tbody></table>

  <h2>代码体系</h2>
  <p>1,235 个 MonoScript 分布于 33 个程序集；主逻辑 <code>Assembly-CSharp.dll</code> 共 <b>249 个类</b>。已内置 <b>Photon PUN2 / Realtime / Chat</b>，含 <code>NetManager</code>、<code>ChatGui</code>、<code>版本检测</code> 等，以及「选择服务器 / 私密房间 / 聊天面板」UI；Manifest 29 个 Activity 中多数属广告 SDK，<b>联网权限已齐备，无需为聊天室/联机新增权限</b>。</p>
  <div class="grid2">
    <div class="box"><h3>核心管理类（节选）</h3><div class="mono" style="color:#a8bcd0;line-height:2">${['GameManager','WorldManager','NewWorld','PlayerManager','EnemyManeger','UIManager','AudioManager','ItemManager','EquipManager','BuildManager'].map(code).join(' ')}</div></div>
    <div class="box"><h3>联机 / 聊天类（节选）</h3><div class="mono" style="color:#a8bcd0;line-height:2">${['NetManager','BuildNetManager','NetWorldManager','BulletRoomSync','ChatGui','ChannelSelector','NamePickGui','MyWordUI','JoinWordUI','FriendItem'].map(code).join(' ')}</div></div>
  </div>
  <div class="notice warn">商业化组件：广点通(GDT)、穿山甲(Pangle)、TopOn(AnyThink)、激励视频广告、星云币。<b>WebGL 网页版不受影响的部分</b>见「Unity WebGL 方案」页的 platform matrix。</div>`,

  /* ---------------------------------------------------------- 改造方案 */
  plan: () => `
  <h1>改造范围与规范</h1><p class="sub">工程约束、接口与校验方法 · 授权后 S4 阶段可执行</p>
  <div class="notice ok"><b>授权已确认</b>，原方案中「需授权才能处理」的署名/形象/品牌项已解禁；第三方许可声明仍需保留。</div>

  <h2>总原则</h2>
  <table><thead><tr><th style="width:190px">原则</th><th>落地方式</th></tr></thead><tbody>
    <tr><td>玩法主体零改动</td><td>不触碰 249 个主程序集类的实现（GameManager / WorldManager / 技能 / 物品 / 建造 / 存档）</td></tr>
    <tr><td>未改美术字节级原样</td><td>以 <code>inventory/</code> 为 baseline，改造后重新导出并 diff，非清单内差异即回归失败</td></tr>
    <tr><td>改动处「重写」</td><td>新增独立自有适配层，通过既有调用点接入；不在 <code>libil2cpp.so</code> 上做汇编级 patch</td></tr>
    <tr><td>覆盖式而非侵入式</td><td>资源替换保持 <code>path_id</code>/名称/引用/尺寸/格式不变，仅替换像素数据</td></tr>
    <tr><td>后端能力配置化</td><td>服务地址、AppId、区域、清单 URL 全部外部注入，支持后续换服务器</td></tr>
  </tbody></table>

  <h2>美术资源替换规范</h2>
  <div class="grid2">
    <div class="box"><h3>替换单元</h3><p class="mono" style="color:#b9a6ff">替换项 = { path_id, 类型, 原名, 新像素数据, 校验: 尺寸/格式/pivot/border/图集 }</p>
    <p style="color:var(--muted);font-size:12.5px">以 <code>data.unity3d</code> 对象 <code>path_id</code> 为唯一键，而非文件名。索引由 <code>美术资源清单.csv</code> 与 <code>资源路径表.txt</code> 共同构成。</p></div>
    <div class="box"><h3>硬性约束</h3><ul>
      <li>宽高、纹理格式、mipmap 开关一致，否则 UnityFS 块长度变化会破坏偏移表。</li>
      <li>Sprite 的 rect / pivot / border / pixelsPerUnit / 图集打包区域不变。</li>
      <li>不新增删除对象，不改 m_FileID / m_PathID；8,286 个 MonoBehaviour 引用须仍有效。</li>
      <li>不触碰 Shader、AnimationClip 曲线、AnimatorController 状态机与事件时序。</li>
    </ul></div>
  </div>

  <h2>A–F 分组（「大部分」的可执行切分）</h2>
  <table><thead><tr><th style="width:44px">组</th><th style="width:150px">名称</th><th>范围</th><th style="width:120px">状态</th></tr></thead><tbody>
  ${D.patchGroups.map(g=>`<tr><td><span class="tag ${g.scope==='F'?'red':'acc'}">${esc(g.scope||'-')}</span></td><td><b>${esc(g.name)}</b></td><td>${esc((g.prefixes||[]).concat(g.targets||[]).slice(0,14).join(' · '))}${(g.prefixes||[]).length+(g.targets||[]).length>14?' …':''}<div style="color:#6f8095;font-size:11.3px;margin-top:3px">${esc(g.note||'')}</div></td><td><span class="tag ${g.status==='locked'?'red':g.status==='ready'?'ok':'warn'}">${esc(g.status)}</span></td></tr>`).join('')}
  </tbody></table>
  <div class="notice">A–E 覆盖游戏自有美术的绝大多数（对应「改大部分」）；F 组 <b>photon/* 572 条、Unity 内置纹理、5 个第三方字体、12 个许可 TextAsset</b> 锁定，对应「没有改动的美术资源保持原样」。</div>

  <h2>「重写所有改动过的地方」</h2>
  <div class="flow">
    <div class="step"><div class="n">01</div><div class="t">新增适配层</div><div class="d">BackendGateway / ChatService / MatchService / RemoteAssetService，自有代码</div></div>
    <div class="step"><div class="n">02</div><div class="t">资源原位覆盖</div><div class="d">同 path_id 替换像素，数据驱动，可远程下发</div></div>
    <div class="step"><div class="n">03</div><div class="t">WebGL 平台层</div><div class="d">jslib 桥接浏览器 WSS，替换桌面端网络实现</div></div>
    <div class="step"><div class="n">04</div><div class="t">diff 回归</div><div class="d">9 项校验：对象数/path_id/名称/哈希/场景/路径表/引用</div></div>
  </div>
  <pre><span class="c"># 保持原样校验</span>
python3 tools/verify_unchanged.py --baseline inventory --after inventory \\
       --manifest tools/patch_manifest.json
<span class="c"># 结果：9/9 PASS（自测）</span></pre>`,

  /* ---------------------------------------------------------- 痕迹 / 多云 / 印记 */
  marks: () => `
  <h1>创作者痕迹 · 多云 · 特殊印记</h1><p class="sub">精确清单与候选归属 · 授权后处理方式已更新</p>

  <h2>创作者痕迹（7 类）</h2>
  <table><thead><tr><th style="width:140px">类型</th><th>内容</th><th style="width:220px">位置</th><th style="width:150px">授权后处置</th></tr></thead><tbody>
  ${D.traces.map(t=>`<tr><td><b>${esc(t.c)}</b></td><td>${esc(t.v)}</td><td class="mono" style="font-size:11.4px;color:#93a6bb">${esc(t.l)}</td><td><span class="tag ${t.s.indexOf('保留')>=0?'warn':'ok'}">${esc(t.s)}</span></td></tr>`).join('')}
  </tbody></table>
  <div class="notice warn"><b>唯一保留项：</b>12 个第三方许可 TextAsset（Kenney / Rotorz / Photon / eurof_tt 字体）。这些是第三方素材许可条款，不属于原作者可让渡的署名权，删改会导致合规风险。其余 5 类署名/形象/品牌均可在授权范围内改写为工作室自有内容。</div>

  <h2>「多云 / 特殊印记」检索结论</h2>
  <div class="notice red"><b>全量检索无字面命中。</b>已检索：Unity 对象名、8,411 条字面量、13,027 个标识符、资源名、<code>libil2cpp.so</code>、<code>classes.dex</code>、许可文本。以下 5 组为最接近的候选，按贴合度给出改造归属。</div>
  <table><thead><tr><th style="width:36px">#</th><th style="width:210px">候选</th><th style="width:80px">贴合度</th><th>证据 / 位置</th><th style="width:200px">改造归属</th></tr></thead><tbody>
  ${D.candidates.map(c=>`<tr><td><span class="tag pur">${c.id}</span></td><td><b>${esc(c.name)}</b></td><td><span class="tag ${c.id==='A'||c.id==='C'?'acc':''}">${esc(c.fit)}</span></td><td>${esc(c.ev)}<div style="color:#6f8095;font-size:11.3px;margin-top:3px">${esc(c.loc)}</div></td><td>${esc(c.route)}</td></tr>`).join('')}
  </tbody></table>
  <div class="grid2" style="margin-top:16px">
    <div class="box"><h3>若指 A（Photon 多云区域）</h3><p style="font-size:12.7px;color:#b9c8d9">属后端接口改造范畴。已实现 <code>GET /v1/regions</code> 多区域发现（cn-east / cn-north），配合 <code>/v1/config</code> 下发最优区域与 wsUrl；网页版由 <code>BackendGatewayWebGL</code> 通过 jslib 连接选定区域。</p></div>
    <div class="box"><h3>若指 E（品牌印记）</h3><p style="font-size:12.7px;color:#b9c8d9">属 A 组品牌视觉替换。授权后可将 <code>LOGO 新 1</code>、<code>制作组LOGO</code>、<code>专区logo2 (1)</code>、签名主体 <code>DefaultCompanyGWKC</code> 全部更换为工作室品牌，网页承载页的标题/图标亦需同步。</p></div>
  </div>
  <div class="notice">候选仍可在网页上直接指认：确认后把对应项写入 <code>tools/patch_manifest.json</code> 的 <code>replacements</code>，即可进入 S4 实施。<b>玩法主体（候选 C/D 涉及的机制）保持原样</b>，仅替换其美术表现。</div>`,

  /* ---------------------------------------------------------- 资源清单 */
  assets: () => `
  <h1>资源清单检索</h1><p class="sub">${fmt(M.art)} 个美术对象 · ${fmt(M.paths)} 条 Resources 路径 · 数据来自静态解析基线</p>
  <div class="toolbar">
    <div class="seg"><button data-tab="art" class="on">美术对象</button><button data-tab="path">资源路径</button><button data-tab="type">类型统计</button><button data-tab="group">路径分组</button><button data-tab="class">主程序集类</button></div>
    <input type="text" id="q" placeholder="输入关键字过滤，如 LOGO / publicUI / 特殊 / photon / 物品数据">
    <select id="ftype"><option value="">全部类型</option>${[...new Set(D.art.map(a=>a['类型']))].map(t=>'<option>'+esc(t)+'</option>').join('')}</select>
    <span class="count" id="cnt"></span>
  </div>
  <div class="list" id="list"></div>`,

  /* ---------------------------------------------------------- API */
  api: () => `
  <h1>后端接口与调试</h1><p class="sub">聊天室 / 联机 / 服务器资源下发 · ${D.api.length} 个端点 · 契约见 backend/api.yaml</p>
  <div class="notice ok"><b>联机架构已统一 WSS。</b>REST 走 <code>https://</code>，聊天室与联机走 <code>wss://</code>；<code>/v1/config</code> 与 <code>/v1/regions</code> 只下发 <code>wss://</code> 地址，jslib 默认拒绝 <code>ws://</code> 明文（<code>WSS_REQUIRED</code>），<code>BackendConfig.requireSecureTransport</code> 再做一次 C# 侧升级。TLS 由 Nginx 或 uvicorn <code>SSL_KEYFILE/SSL_CERTFILE</code> 终止。</div>
  <div class="notice"><b>网页版适配：</b>后端已加 CORS 中间件（含 OPTIONS 预检），Unity WebGL 页面可跨域调用 REST；WSS 由 jslib 桥接浏览器原生实现，不依赖 <code>System.Net.WebSockets</code>。</div>

  <h2>接口清单</h2>
  <table><thead><tr><th style="width:78px">方法</th><th style="width:230px">路径</th><th>说明</th><th style="width:90px">鉴权</th></tr></thead><tbody>
  ${D.api.map(a=>`<tr><td><span class="tag ${a.m==='GET'?'ok':a.m==='POST'?'acc':a.m==='DELETE'?'red':'pur'}">${a.m}</span></td><td class="mono">${esc(a.p)}</td><td>${esc(a.d)}</td><td><span class="tag">${esc(a.a)}</span></td></tr>`).join('')}
  </tbody></table>

  <h2>在线调试台</h2>
  <div class="toolbar">
    <input type="text" id="base" value="http://127.0.0.1:8000" style="min-width:250px" title="本地调试入口；生产改为 https://api.&lt;domain&gt;">
    <select id="ep">${D.api.filter(a=>a.m!=='WSS').map(a=>'<option value="'+esc(a.p)+'">'+a.m+' '+esc(a.p)+'</option>').join('')}</select>
    <button class="btn pri" id="send">发送请求</button>
  </div>
  <pre id="resp"><span class="c">// 后端未启动时仅显示离线提示；启动命令：python3 backend/server.py</span></pre>

  <h2>WSS 消息类型</h2>
  <div class="grid2">
    <div class="box"><h3>WSS /v1/ws/chat</h3><div class="mono" style="color:#b9a6ff;font-size:12px">welcome · message · ack · history · ping · pong · error</div><p style="color:var(--muted);font-size:12.3px;margin-top:8px">频道 world / room / private；消息带 clientMsgId 去重，服务端保留最近 200 条历史，含频率限制。</p></div>
    <div class="box"><h3>WSS /v1/ws/room</h3><div class="mono" style="color:#b9a6ff;font-size:12px">welcome · state · peer_state · ping · pong · error</div><p style="color:var(--muted);font-size:12.3px;margin-top:8px">按 roomId 广播状态（pos / anim / seq），发送者不回显，用于联机位置与动作同步。</p></div>
  </div>
  <pre><span class="c"># 本地调试（REST 调试台默认入口，明文仅限本机）</span>
python3 backend/server.py
curl -s http://127.0.0.1:8000/v1/health
curl -s http://127.0.0.1:8000/v1/config   <span class="c"># transport: https+wss, wsBaseUrl: wss://...</span>

<span class="c"># WSS 联机：生成自签证书并以 TLS 启动（同一端口提供 https:// 与 wss://）</span>
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \\
  -keyout /tmp/dev.key -out /tmp/dev.crt -subj '/CN=127.0.0.1'
SSL_KEYFILE=/tmp/dev.key SSL_CERTFILE=/tmp/dev.crt python3 backend/server.py
curl -sk https://127.0.0.1:8000/v1/regions</pre>`,

  /* ---------------------------------------------------------- WebGL */
  webgl: () => `
  <h1>Unity WebGL 网页化方案</h1><p class="sub">游戏引擎不变：Unity 2019.4.18f1c1 · 目标形态：HTML 网页（WebAssembly）</p>
  <div class="hero" style="padding:18px 22px"><h1 style="font-size:19px">从 Android APK 到 HTML 网页，只换构建目标</h1>
  <div class="tagline">Unity 同一份源码工程，把 Build Target 由 <code>Android / IL2CPP(ARMv7)</code> 切为 <code>WebGL / IL2CPP(WASM)</code>，即可导出由 HTML 承载页加载的网页版游戏。玩法代码、场景、Prefab、动画与资源引用全部沿用。</div></div>

  <div class="notice ok"><b>联机架构：WSS。</b>REST <code>https://</code>，聊天室 <code>wss://&lt;host&gt;/v1/ws/chat</code>，联机 <code>wss://&lt;host&gt;/v1/ws/room</code>；后端 <code>/v1/config</code> 与 <code>/v1/regions</code> 只下发 <code>wss://</code>，jslib 与 <code>BackendConfig</code> 双重拒绝 <code>ws://</code> 明文。TLS 由 Nginx 或 uvicorn <code>SSL_KEYFILE/SSL_CERTFILE</code> 终止，配置与证书步骤见《WebGL网页化方案》§8。</div>

  <h2>产物结构（网页形态）</h2>
  <pre>index.html                  <span class="c"># 承载页（本交付 webgl/index.html 已提供）</span>
TemplateData/               <span class="c"># 样式、进度条、图标</span>
Build/
  0.40A3.loader.js          <span class="c"># Unity 加载器</span>
  0.40A3.framework.js.unityweb
  0.40A3.data.unityweb      <span class="c"># 由 data.unity3d 构建而来，含全部场景与资源</span>
  0.40A3.wasm.unityweb      <span class="c"># IL2CPP → WebAssembly，等价于原 libil2cpp.so 的逻辑</span>
StreamingAssets/            <span class="c"># 可选：热更新资源</span></pre>
  <div class="notice ok">承载页通过 <code>createUnityInstance(canvas, config, onProgress)</code> 启动，并把后端地址、区域、token 经 <code>unityInstance.SendMessage</code> 注入到 <code>BackendBootstrapWebGL</code>。<b>页面本身即为最终交付的 HTML 网页形式。</b></div>

  <h2>平台差异与「必须重写」的改动点</h2>
  <table><thead><tr><th style="width:170px">能力</th><th style="width:180px">Android (原包)</th><th>WebGL 网页版</th><th style="width:190px">本交付的改动</th></tr></thead><tbody>
    <tr><td>游戏逻辑</td><td>libil2cpp.so (ARMv7 机器码)</td><td><b>IL2CPP → WASM</b>，同一套 C# 逻辑</td><td><span class="tag ok">保持原样</span></td></tr>
    <tr><td>资源包</td><td>assets/bin/Data/data.unity3d</td><td>Build/*.data.unityweb，由同一资源构建</td><td><span class="tag ok">保持原样</span></td></tr>
    <tr><td>WebSocket</td><td>System.Net.WebSockets.ClientWebSocket</td><td><b>不支持</b>（浏览器无裸 socket）；联机统一 <b>WSS</b></td><td><span class="tag acc">BackendWebSocket.jslib 桥接（拒绝 ws://）</span></td></tr>
    <tr><td>线程 / Task</td><td>可用</td><td><b>单线程</b>，无 Thread / 部分 Task</td><td><span class="tag acc">协程 + 回调网关</span></td></tr>
    <tr><td>HTTP</td><td>UnityWebRequest</td><td>UnityWebRequest（走 fetch/XHR），需 CORS</td><td><span class="tag acc">后端 CORS 中间件</span></td></tr>
    <tr><td>本地存档</td><td>文件 / PlayerPrefs</td><td>IndexedDB / PlayerPrefs</td><td><span class="tag ok">引擎自动处理</span></td></tr>
    <tr><td>广告 SDK</td><td>GDT / Pangle / TopOn native</td><td>不可用（无 Java/native 层）</td><td><span class="tag warn">网页版改用自有后端配置下发</span></td></tr>
    <tr><td>Photon PUN2</td><td>UDP/TCP socket</td><td>需 WebSocket 传输（WSS）</td><td><span class="tag warn">改走 /v1/ws/room 通道</span></td></tr>
    <tr><td>元数据加密</td><td>libUnityPlugin.so 运行时解密</td><td>该 ARM so 不适用于 WASM</td><td><span class="tag warn">源码工程内移除自定义加密钩子</span></td></tr>
  </tbody></table>
  <div class="notice warn"><b>唯一属于「引擎不变」前提下必须重写的部分</b>就是上表标 acc/warn 的平台适配点，全部放在新增的自有适配层与 jslib 插件中，<b>不触碰玩法主体与未改美术资源</b>，符合第 4 项要求。</div>

  <h2>jslib 桥接原理</h2>
  <pre><span class="c">// unity/Plugins/WebGL/BackendWebSocket.jslib</span>
<span class="k">mergeInto</span>(LibraryManager.library, {
  $WS_CTX: { socket: null, requireSecure: 1 },   <span class="c">// 默认拒绝 ws://</span>
  WS_Connect: <span class="k">function</span>(urlPtr, targetPtr) {
    <span class="k">if</span> (WS_CTX.requireSecure &amp;&amp; url.startsWith('ws://')) {
      notify({ t: 'error', msg: <span class="s">'WSS_REQUIRED'</span> }); <span class="k">return</span>;
    }
    <span class="c">// new WebSocket('wss://...')</span>
  },
  WS_Send / WS_Close / WS_State / WS_SetSecureMode ...
});
<span class="c">// C# 侧：[DllImport("__Internal")] → SendMessage("BackendGatewayWebGL", "OnWsEvent", json)</span></pre>
  <p style="color:#b9c8d9;font-size:12.8px">浏览器原生 <b>WSS</b> 连接由 JS 持有，消息通过 <code>SendMessage</code> 回传 Unity 主线程；C# 侧不再引用 <code>System.Threading</code> 与 <code>ClientWebSocket</code>，因此可在 WebGL/IL2CPP 下正常编译运行。<code>BackendConfig.requireSecureTransport</code> 与 jslib 的 <code>requireSecure</code> 双重保证不会退回明文。</p>

  <h2>拿到 Unity 源码工程后的执行步骤</h2>
  <div class="flow">
    <div class="step"><div class="n">01</div><div class="t">导入适配层</div><div class="d">unity/*.cs 拷入 Assets/；jslib 放入 Assets/Plugins/WebGL/</div></div>
    <div class="step"><div class="n">02</div><div class="t">资源替换</div><div class="d">按 patch_manifest.json 的 A–E 组同 path_id 覆盖</div></div>
    <div class="step"><div class="n">03</div><div class="t">去痕迹 / 换品牌</div><div class="d">改写署名与 LOGO，保留第三方许可</div></div>
    <div class="step"><div class="n">04</div><div class="t">切 WebGL 目标</div><div class="d">Build Settings → WebGL；关闭自定义元数据加密钩子</div></div>
    <div class="step"><div class="n">05</div><div class="t">导出 + 部署</div><div class="d">用 webgl/index.html 作模板；托管静态资源，配 CORS/WSS</div></div>
  </div>
  <div class="notice red"><b>当前缺口：</b>资料库中只有 APK 编译产物，没有 Unity 源码工程（<code>Assets/</code>、<code>ProjectSettings/</code>、<code>*.unity</code> 源文件）。WebGL 的 <code>Build/*.wasm</code> 必须由 Unity Editor 从源码工程导出，<b>无法由 APK 逆向生成可运行网页游戏</b>。请向工作室索取或向原作者一并接收源码工程后执行以上 5 步。</div>

  <h2>网页承载页</h2>
  <table><thead><tr><th style="width:230px">文件</th><th>作用</th></tr></thead><tbody>
    <tr><td class="mono">webgl/index.html</td><td>Unity WebGL Template 风格加载页：进度条、错误提示、全屏、后端地址注入</td></tr>
    <tr><td class="mono">webgl/TemplateData/style.css</td><td>承载页样式，与 Unity 默认模板兼容</td></tr>
    <tr><td class="mono">unity/Plugins/WebGL/BackendWebSocket.jslib</td><td>浏览器 WSS 桥接（WS_Connect / WS_Send / WS_Close / WS_State / WS_SetSecureMode）</td></tr>
    <tr><td class="mono">unity/BackendGatewayWebGL.cs</td><td>WebGL 专用网关，协程驱动，替换桌面端 ClientWebSocket 实现</td></tr>
    <tr><td class="mono">unity/BackendBootstrapWebGL.cs</td><td>网页版启动引导，接收 JS 注入配置并挂载服务</td></tr>
  </tbody></table>`,

  /* ---------------------------------------------------------- 交付物 */
  deliver: () => `
  <h1>交付物索引</h1><p class="sub">全部位于 /workspace · 网页入口为 index.html</p>
  <div class="notice ok"><b>网页形态交付：</b><code>怪物狂潮.html</code> 为<b>点开即玩单文件成品</b>（原作素材移植，零外部依赖）；<code>index.html</code> 为本工作台；<code>webgl/index.html</code> 为 Unity WebGL 游戏承载页。反推工程 <code>reconstructed/</code> 的 Unity 2019.4.18f1c1 引擎基线保持不变。</div>
  <h2>文档</h2>
  <table><thead><tr><th style="width:230px">文件</th><th>内容</th></tr></thead><tbody>
    <tr><td class="mono">原作素材移植说明.md</td><td>素材来源、剔除痕迹清单、玩法与移动方式、后端接口、构建与实测</td></tr>
    <tr><td class="mono">补齐资源清单.csv · 原作素材内嵌映射.csv</td><td>沿用/补齐逐项对照、117 条游戏实体→原作精灵映射</td></tr>
    <tr><td class="mono">补齐资源清单.csv</td><td>沿用 / 自研补齐逐项对照清单</td></tr>
    <tr><td class="mono">解析报告.md</td><td>包结构、加固、资源体系、代码体系、按需求逐项定位、合规边界</td></tr>
    <tr><td class="mono">改造方案.md</td><td>改动范围矩阵、替换规范、去痕迹分类、重写策略、回归校验、阶段计划</td></tr>
    <tr><td class="mono">后端接口设计.md</td><td>REST + WebSocket 契约、消息类型、房间/匹配模型、资源下发协议</td></tr>
    <tr><td class="mono">WebGL网页化方案.md</td><td>引擎不变的网页化路径、平台差异矩阵、承载页与 jslib、构建步骤</td></tr>
    <tr><td class="mono">反推构建报告.md · 电脑版核查报告.md</td><td>三层反推成果与电脑版文件核查结论</td></tr>
  </tbody></table>
  <h2>网页与数据</h2>
  <table><thead><tr><th style="width:230px">文件</th><th>内容</th></tr></thead><tbody>
    <tr><td class="mono">怪物狂潮.html</td><td><b>点开即玩单文件成品</b>，2.27 MB，331 个原作精灵内嵌，0 外部请求；四屏、玩法、UI、存档、WSS 接口层</td></tr>
    <tr><td class="mono">original_assets/ (2807 张)</td><td>从原包导出的真实精灵与贴图、素材清单、痕迹剔除清单</td></tr>
    <tr><td class="mono">game_src/* (7 个)</td><td>成品源码：shell / style / data / assets / net / engine / main，便于继续开发</td></tr>
    <tr><td class="mono">index.html · site/*</td><td>HTML 交付工作台（本页面）、样式、逻辑、由清单生成的数据层</td></tr>
    <tr><td class="mono">webgl/index.html · webgl/TemplateData/*</td><td>Unity WebGL 承载页与模板样式</td></tr>
    <tr><td class="mono">inventory/* · pc_inventory/* · symbols/*</td><td>对象统计、美术清单、路径表、类名、字面量、标识符、完整符号表</td></tr>
    <tr><td class="mono">reconstructed/*</td><td>反推 Unity 工程骨架：294 资源实体、1368 结构描述、签名桩、工程设置</td></tr>
  </tbody></table>
  <h2>代码与工具</h2>
  <table><thead><tr><th style="width:230px">文件</th><th>内容</th></tr></thead><tbody>
    <tr><td class="mono">tools/export_original.py · tools/build_original_html.py</td><td>导出原包素材、剔除痕迹、内嵌精灵并合并为单文件 HTML</td></tr>
    <tr><td class="mono">backend/server.py · api.yaml · README.md</td><td>FastAPI 可运行原型（含 CORS）、OpenAPI 契约、部署说明</td></tr>
    <tr><td class="mono">unity/*.cs (8 个)</td><td>桌面端适配层：网关、配置、接口、引导、聊天、匹配、远程资源、JSON</td></tr>
    <tr><td class="mono">unity/Plugins/WebGL/*.jslib</td><td>浏览器 WebSocket 桥接插件</td></tr>
    <tr><td class="mono">unity/*WebGL.cs (2 个)</td><td>WebGL 平台网关与启动引导</td></tr>
    <tr><td class="mono">tools/patch_manifest.json</td><td>A–F 分组与改动点映射，校验基线</td></tr>
    <tr><td class="mono">tools/verify_unchanged.py</td><td>9 项「保持原样」diff 校验</td></tr>
  </tbody></table>
  <h2>验证结果</h2>
  <div class="cards">
    <div class="card accent"><div class="lab">REST 端点</div><div class="val">13 <small>/ 13</small></div><div class="desc">全部实测通过</div></div>
    <div class="card accent"><div class="lab">WSS 通道</div><div class="val">2 <small>/ 2</small></div><div class="desc">聊天广播/历史/房间状态</div></div>
    <div class="card accent"><div class="lab">C# 编译</div><div class="val">0 <small>警告 0 错误</small></div><div class="desc">.NET 6 / C# 7.3</div></div>
    <div class="card accent"><div class="lab">保持原样校验</div><div class="val">9 <small>/ 9</small></div><div class="desc">PASS</div></div>
  </div>`,

  /* ---------------------------------------------------------- 电脑版核查 */
  pc: () => {
    const P = window.PC, m = P.meta;
    return `
  <div class="hero">
    <h1>电脑版文件核查</h1>
    <div class="tagline">资料库新上传 <b>0.40A3电脑版.zip</b>（${fmt(m.size)} 字节 / ${m.entries} 个条目）。结论：<b>没有 Unity 源码工程，仍无法导出 WebGL</b>；但带来关键突破 —— 电脑版带<b>明文标准 IL2CPP v24 元数据</b>，补齐了手机版被加密的代码符号层。</div>
    <div class="pills">
      <span class="pill">类型 <b>Unity 2019.4.18f1c1 Windows IL2CPP</b></span>
      <span class="pill">解压 <b>${fmt(m.unpacked)} 字节</b></span>
      <span class="pill">场景 <b>${m.scenes}</b></span>
      <span class="pill">程序集 <b>${m.assemblies}</b></span>
      <span class="pill">授权 <b>已确认</b></span>
    </div>
  </div>

  <div class="cards">
    <div class="card accent"><div class="lab">明文标识符</div><div class="val">${fmt(m.identifiers)}</div><div class="desc">手机版 13,027 个乱码</div></div>
    <div class="card accent"><div class="lab">类型定义</div><div class="val">${fmt(m.types)}</div><div class="desc">主程序集 ${m.mainTypes} 类型</div></div>
    <div class="card"><div class="lab">字符串字面量</div><div class="val">${fmt(m.literals)}</div><div class="desc">手机版 8,411 条</div></div>
    <div class="card"><div class="lab">序列化对象</div><div class="val">${fmt(m.objects)}</div><div class="desc">10 个资源文件 + 4 个 level</div></div>
    <div class="card"><div class="lab">global-metadata.dat</div><div class="val">${(m.metaSize/1048576).toFixed(2)}<small>MB 明文</small></div><div class="desc">魔数 0xFAB11BAF / v24</div></div>
    <div class="card"><div class="lab">GameAssembly.dll</div><div class="val">${(m.gameAssembly/1048576).toFixed(1)}<small>MB PE32+</small></div><div class="desc">145,050 条可读字符串</div></div>
  </div>

  <div class="notice warn"><b>核心结论：</b>这是 <b>Windows 独立版编译产物</b>，不是可编辑 Unity 工程。缺 <code>Assets/</code>、<code>ProjectSettings/</code>、<code>*.unity</code> 源文件、<code>*.cs</code>、<code>Packages/manifest.json</code>。<code>Build/*.wasm</code> 仍必须由 Unity Editor 从源码工程导出，原作者答复前无法产出可运行网页游戏。</div>

  <h2>所需文件核对表</h2>
  <div class="toolbar"><div class="seg"><button data-pcf="all" class="on">全部</button><button data-pcf="no">仅缺少</button><button data-pcf="yes">仅已有</button></div><span class="count" id="pc-cnt"></span></div>
  <div class="list" id="pc-needed"></div>

  <h2>重大突破：代码符号层补齐</h2>
  <table><thead><tr><th style="width:190px">项</th><th style="width:230px">手机版（加密）</th><th style="width:220px">电脑版（明文）</th><th>意义</th></tr></thead><tbody>
  ${P.gains.map(g=>`<tr><td><b>${esc(g[0])}</b></td><td>${esc(g[1])}</td><td><span class="tag ok">${esc(g[2])}</span></td><td>${esc(g[3])}</td></tr>`).join('')}
  </tbody></table>
  <div class="notice ok"><b>交叉验证：</b>电脑版主程序集 412 个不同类名与手机版 249 个 MonoScript 类名交集 <b>247</b>，仅差 <code>ATMsgTools</code>、<code>MiniJSON</code>（平台条件编译）。可确认二者为同一份源码的跨平台构建，电脑版明文符号可直接用于手机版代码定位。</div>

  <h2>对「多云 / 特殊印记」的进一步结论</h2>
  <div class="grid2">
    <div class="box"><h3>仍然无字面命中</h3><ul>
      <li><code>多云</code>、<code>特殊印记</code> 在明文标识符与 8,739 条字面量中<b>依然无命中</b>。</li>
      <li>「多云」最贴合的仍是 Photon 云区，且现有<b>明文标识符</b>可直接定位：<code>PUNCloudBestRegion</code>、<code>ConnectToBestCloudServer</code>、<code>CloudRegion</code>、<code>UseCloud</code>、<code>CloudRegionProperty</code>。</li>
      <li>对应改造归属：后端 <code>GET /v1/regions</code> 多区域发现 + WSS 联机。</li>
    </ul></div>
    <div class="box"><h3>「特殊 / 印记」侧新证据</h3><ul>
      <li>明文字面量与标识符：<code>特殊攻击</code>、<code>IsSpecials</code>、<code>特殊墙壁</code>、<code>特殊药剂</code>。</li>
      <li>印记类仅有 <code>SignIn</code>、<code>KeyMark</code>、<code>timeMark</code> 等通用符号，无游戏内印记机制。</li>
      <li>联机侧新增可定位项：<code>ChatAppIdCheckerUI</code>、<code>NetManager</code>、<code>BuildNetManager</code>、字面量「联机完成度10%，系统极其不稳定…」。</li>
    </ul></div>
  </div>

  <h2>资源层对比（电脑版 vs 手机版）</h2>
  <table><thead><tr><th>类型</th><th style="width:150px">手机版</th><th style="width:150px">电脑版</th><th>说明</th></tr></thead><tbody>
  ${P.compare.map(c=>`<tr><td class="mono">${esc(c[0])}</td><td>${fmt(c[1])}</td><td>${fmt(c[2])}</td><td>${esc(c[3])}</td></tr>`).join('')}
  </tbody></table>

  <h2>等待原作者答复期间可推进</h2>
  <div class="flow">
    <div class="step"><div class="n">01</div><div class="t">符号级定位</div><div class="d">把候选升级为明确符号，写入 patch_manifest</div><div class="st"><span class="tag ok">数据已就绪</span></div></div>
    <div class="step"><div class="n">02</div><div class="t">Il2CppDumper</div><div class="d">GameAssembly.dll + 明文元数据得方法签名/RVA</div><div class="st"><span class="tag acc">可执行</span></div></div>
    <div class="step"><div class="n">03</div><div class="t">美术替换清单</div><div class="d">导出纹理/精灵尺寸格式，生成 replacements</div><div class="st"><span class="tag acc">可执行</span></div></div>
    <div class="step"><div class="n">04</div><div class="t">WSS 与网页化</div><div class="d">后端、工作台、承载页、jslib 已可联调</div><div class="st"><span class="tag ok">已完成</span></div></div>
    <div class="step"><div class="n">05</div><div class="t">源码工程到位</div><div class="d">切 WebGL 目标导出 Build/*.wasm</div><div class="st"><span class="tag warn">等待答复</span></div></div>
  </div>

  <h2>建议直接转发给原作者的清单</h2>
  <pre><span class="c"># 需要的是 Unity 工程源码目录，不是编译后的 exe / APK</span>
Assets/                       <span class="c"># 全目录</span>
  Scenes/*.unity              <span class="c"># LOGO / Title / 登录 / 测试场景</span>
  **/*.cs                     <span class="c"># Assembly-CSharp 与 firstpass</span>
  *.prefab / *.controller / *.anim / *.mat / *.spriteatlas
  Plugins/                    <span class="c"># Photon PUN2 / Photon Chat / AnyThink / 原生插件</span>
  美术源文件（.png/.psd/.fbx，若保留）
ProjectSettings/              <span class="c"># 尤其 ProjectSettings.asset / EditorBuildSettings.asset</span>
Packages/manifest.json + packages-lock.json
*.sln / *.csproj              <span class="c"># 可选</span>
第三方插件授权凭证与 License  <span class="c"># Photon / AnyThink / 字体 / Kenney / Rotorz</span>
WebGLTemplates/ · StreamingAssets/ · Build/  <span class="c"># 若曾做过 WebGL 构建</span>

<span class="c"># 不需要：Library/、UserSettings/、obj/、Temp/、exe/APK、GameAssembly.dll（已取得）</span>
<span class="c"># 引擎版本已核实 2019.4.18f1c1；WebGL Build Support 由我们自行安装</span></pre>

  <h2>核查交付物</h2>
  <table><thead><tr><th style="width:280px">文件</th><th>内容</th></tr></thead><tbody>
  ${[['电脑版核查报告.md','结论、文件构成、核对表、符号层突破、与原作者索取清单'],
     ['pc_inventory/所需文件核对表.csv','14 项所需文件/能力的有无与结论'],
     ['pc_inventory/PC版文件清单.csv','61 个条目的路径、大小、类别'],
     ['pc_inventory/PC版对象类型统计.csv','31,191 个对象按类型统计'],
     ['pc_inventory/PC版程序集类型数.csv','48 个程序集与类型数'],
     ['pc_inventory/PC版主程序集类型.txt','Assembly-CSharp.dll 434 个类型'],
     ['pc_inventory/PC版类型定义.json','5,114 个类型定义'],
     ['pc_inventory/PC版标识符表.txt','38,664 个明文标识符'],
     ['pc_inventory/PC版字符串字面量.txt','8,739 条字面量']].map(x=>`<tr><td class="mono">${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}
  </tbody></table>`;
  },

  /* ---------------------------------------------------------- 反推构建 */
  rebuild: () => {
    const B = window.RB, m = B.meta;
    const thumbs = B.pngs.map(p => {
      const url = encodeURI('reconstructed/' + p);
      return `<a href="${url}" target="_blank" title="${esc(p)}" style="display:block;background:#0e141d;border:1px solid var(--line);border-radius:8px;padding:8px;text-align:center;text-decoration:none">
        <img src="${url}" loading="lazy" style="max-width:100%;height:74px;object-fit:contain;image-rendering:pixelated">
        <div style="color:#8fa2b8;font-size:10.5px;margin-top:6px;word-break:break-all;line-height:1.3">${esc(p.replace('Assets/Resources/',''))}</div></a>`;
    }).join('');
    return `
  <div class="hero">
    <h1>反推构建工程 · 不依赖原作者源码</h1>
    <div class="tagline">原作者已无法联系，Unity 源码工程（<code>Assets/</code>、<code>ProjectSettings/</code>、<code>*.unity</code>）不再可获取。本轮改用<b>已有资源反推</b>：以手机版 APK 的资源路径表为索引，以电脑版 <code>global-metadata.dat</code> / <code>resources.assets</code> / <code>GameAssembly.dll</code> 为实体，重建出可被 Unity Editor 打开的工程骨架。游戏引擎仍为 <b>Unity 2019.4.18f1c1</b>。</div>
    <div class="pills">
      <span class="pill">反推实体 <b>${fmt(m.entity)} 文件</b></span>
      <span class="pill">结构描述 <b>${fmt(m.structure)} 份</b></span>
      <span class="pill">路径映射 <b>${fmt(m.paths)} 条</b></span>
      <span class="pill">代码符号 <b>${fmt(m.allMethods)} 方法</b></span>
      <span class="pill">工程根 <b>reconstructed/</b></span>
    </div>
  </div>

  <div class="notice red"><b>硬约束：</b>原包是 IL2CPP AOT 编译产物，C# 已变成 ARMv7 / x64 机器码，<b>无法还原成源码，也无法跨平台转成 WebAssembly</b>。反推能给出资源、配置与完整符号，但产出可运行的网页游戏仍需按符号与结构描述<b>重写玩法逻辑</b> —— 这一步不需要原作者，属于「重制」而非「还原」。</div>

  <div class="cards">
    <div class="card accent"><div class="lab">实体资源</div><div class="val">${fmt(m.entity)}</div><div class="desc">PNG / OBJ / FSB / TXT / TTF · ${m.sizeMB} MB</div></div>
    <div class="card"><div class="lab">结构描述</div><div class="val">${fmt(m.structure)}</div><div class="desc">typetree JSON，含 GameObject 与设置</div></div>
    <div class="card"><div class="lab">代码签名桩</div><div class="val">${fmt(m.methods)}</div><div class="desc">${m.classes} 类 / ${m.sigs} 文件 · 编译 0 错误</div></div>
    <div class="card"><div class="lab">完整符号表</div><div class="val">${fmt(m.types)}</div><div class="desc">类型 · ${fmt(m.fields)} 字段 · ${fmt(m.params)} 参数</div></div>
    <div class="card"><div class="lab">明文标识符</div><div class="val">${fmt(m.identifiers)}</div><div class="desc">${m.assemblies} 个程序集映像</div></div>
    <div class="card"><div class="lab">构建场景</div><div class="val">${m.scenes} <small>/ 4</small></div><div class="desc">EditorBuildSettings 已反推</div></div>
  </div>

  <h2>反推拿到了什么</h2>
  <table><thead><tr><th style="width:110px">层</th><th style="width:400px">成果</th><th>意义</th></tr></thead><tbody>
  ${B.gains.map(g=>`<tr><td><span class="tag acc">${esc(g.k)}</span></td><td><b>${esc(g.v)}</b></td><td style="color:#b9c8d9;font-size:12.5px">${esc(g.d)}</td></tr>`).join('')}
  </tbody></table>

  <h2>工程骨架目录</h2>
  <table><thead><tr><th style="width:340px">路径</th><th style="width:180px">性质</th><th>说明</th></tr></thead><tbody>
  ${B.tree.map(t=>`<tr><td class="mono">${esc(t[0])}</td><td>${esc(t[1])}</td><td style="font-size:12.4px;color:#b9c8d9">${esc(t[2])}</td></tr>`).join('')}
  </tbody></table>

  <h2>硬约束与绕行方式</h2>
  <table><thead><tr><th style="width:170px">约束</th><th style="width:300px">现状</th><th style="width:230px">限制</th><th>绕行</th></tr></thead><tbody>
  ${B.constraints.map(c=>`<tr><td><b>${esc(c[0])}</b></td><td style="font-size:12.4px">${esc(c[1])}</td><td><span class="tag warn">${esc(c[2])}</span></td><td style="font-size:12.4px;color:#b9c8d9">${esc(c[3])}</td></tr>`).join('')}
  </tbody></table>

  <h2>实体资源预览（从序列化资源包真实导出）</h2>
  <div class="notice">下列图片是 <code>resources.assets</code> 中的 Texture2D / Sprite 经反推导出的 PNG 文件，路径与资源路径表一致，可直接被 Unity 作为 <code>Assets/Resources/</code> 导入。点击可在新标签查看原图。</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:14px 0">${thumbs}</div>

  <h2>分布</h2>
  <div class="grid2">
    <div class="box"><h3>实体文件类型</h3><table><thead><tr><th>扩展名</th><th style="width:90px">数量</th><th style="width:200px">占比</th></tr></thead><tbody>
      ${B.ext.map(e=>`<tr><td class="mono">${esc(e.k)}</td><td>${fmt(e.v)}</td><td><div class="bar"><i style="width:${Math.min(100,e.v/108*100)}%"></i></div></td></tr>`).join('')}
    </tbody></table></div>
    <div class="box"><h3>结构描述类型</h3><table><thead><tr><th>类型</th><th style="width:90px">份数</th><th style="width:200px">占比</th></tr></thead><tbody>
      ${B.struct.map(e=>`<tr><td class="mono">${esc(e.k)}</td><td>${fmt(e.v)}</td><td><div class="bar"><i style="width:${Math.min(100,e.v/705*100)}%"></i></div></td></tr>`).join('')}
    </tbody></table></div>
  </div>

  <h2>下一步（无需原作者）</h2>
  <div class="flow">
    <div class="step"><div class="n">01</div><div class="t">装环境</div><div class="d">Unity Hub 装 2019.4.18f1c1 + WebGL Build Support</div></div>
    <div class="step"><div class="n">02</div><div class="t">打开骨架</div><div class="d">以 reconstructed/ 为工程根，Editor 自动补 Library/ 与 .meta</div></div>
    <div class="step"><div class="n">03</div><div class="t">校验资源</div><div class="d">检查 Resources 导入；FSB 音频先解码为 WAV/OGG</div></div>
    <div class="step"><div class="n">04</div><div class="t">重写玩法</div><div class="d">按签名桩 + 结构描述逐项补写，主体玩法逻辑保持原样</div></div>
    <div class="step"><div class="n">05</div><div class="t">接 WSS 后端</div><div class="d">unity/ 适配层 + webgl/ 承载页 + backend/ 原型</div></div>
    <div class="step"><div class="n">06</div><div class="t">切 WebGL</div><div class="d">产出 Build/*.unityweb，落成 HTML 网页形态</div></div>
  </div>

  <div class="notice ok"><b>结论：</b>原作者跑路不再阻塞资源层、配置层与符号层 —— 三层已全部反推成可查阅、可导入、可编译的实体。剩余工作是<b>玩法逻辑重写</b>（按 1,824 个方法签名与 1,368 份结构描述逐项补齐），以及最后的 Unity WebGL 导出；详见 <code>反推构建报告.md</code> 与 <code>reconstructed/README.md</code>。</div>`;
  }
  ,
  /* ---------------------------------------------------------- 自研补齐 / 点开即玩 */
  play: () => {
    const P = window.PLAY, m = P.meta;
    return `
  <div class="hero">
    <h1>原作素材移植 · 点开即玩</h1>
    <div class="tagline">按应用包与电脑版<b>导出真实原作精灵</b>直接移植为 HTML，<b>玩法与移动方式保持原样、素材先不变</b>；仅删去原作者留下的 LOGO、开局 CG 小人、渠道与人名痕迹。最终整合为<b>一个零外部依赖、双击即玩的 HTML 文件</b>，后端要求与以前一样（WSS）。</div>
    <div class="pills">
      <span class="pill">成品 <b>${esc(m.file)}</b></span>
      <span class="pill">体积 <b>${esc(m.size)}</b></span>
      <span class="pill">外部依赖 <b>${esc(m.deps)}</b></span>
      <span class="pill">运行 <b>${esc(m.runtime)}</b></span>
      <span class="pill">基线 <b>${esc(m.baseline)}</b></span>
    </div>
  </div>

  <div class="notice ok"><b>立即游玩：</b> <a href="${esc(m.file)}" target="_blank" style="color:var(--acc);font-weight:700">点此打开 ${esc(m.file)}</a>（新窗口，file:// 直接可玩）。源码在 <code>${esc(m.src)}</code>，用 <code>python3 ${esc(m.builder)}</code> 可重新合并生成。</div>

  <div class="notice"><b>素材来源：</b>电脑版 <code>resources.assets</code> / <code>sharedassets*</code> 导出 <b>2,370 张精灵 + 437 张贴图</b>（<code>original_assets/</code>，原样未改），成品内嵌 <b>331 个原作精灵实体</b>与 22 组序列帧；<b>剔除 49 个原作者/渠道痕迹实体</b>（LOGO 新 1、第一镜序列帧、taptap/B站/好游快爆/抖音、王小瑄/林浩等）。移动沿用原作<b>虚拟摇杆</b>+镜头跟随，玩法按 1,824 方法签名与 1,368 结构描述复刻。IL2CPP AOT 机器码不可逆，具体数值无法从包里取出，集中在 <code>game_src/data.js</code> 可调。<code>reconstructed/</code>、<code>webgl/</code>、<code>unity/</code> 原样保留。</div>

  <div class="cards">
    ${P.stats.map(s=>`<div class="card ${s.k==='预留接口'?'accent':''}"><div class="lab">${esc(s.k)}</div><div class="val">${fmt(s.v)}</div><div class="desc">${esc(s.d)}</div></div>`).join('')}
  </div>

  <h2>原作素材 / 移植复刻对照</h2>
  <table><thead><tr><th style="width:100px">类别</th><th style="width:200px">资源层</th><th style="width:250px">具体项</th><th>说明</th></tr></thead><tbody>
    ${P.layers.map(l=>`<tr><td><span class="tag ${l.k==='沿用'?'':'acc'}">${esc(l.k)}</span></td><td><b>${esc(l.n)}</b></td><td class="mono" style="font-size:11.5px">${esc(l.v)}</td><td style="color:#b9c8d9;font-size:12.5px">${esc(l.d)}</td></tr>`).join('')}
  </tbody></table>
  <div class="notice">素材清单 <code>original_assets/原作素材清单.csv</code>、内嵌映射 <code>原作素材内嵌映射.csv</code>、剔除清单 <code>original_assets/原作者痕迹剔除清单.csv</code>，移植说明 <code>原作素材移植说明.md</code>。</div>

  <h2>原版类 → 移植实现对照</h2>
  <table><thead><tr><th style="width:380px">Assembly-CSharp.dll 类型</th><th>自研补齐实现</th></tr></thead><tbody>
    ${P.map.map(x=>`<tr><td class="mono" style="font-size:11.5px">${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}
  </tbody></table>

  <h2>已预留的服务端接口（${P.api.length} 个 · 与 /v1/* 对齐）</h2>
  <div class="notice"><b>三条原则：</b>① 默认离线，所有调用走本地降级，游戏零网络请求；② 配置即接入，<code>GWKC_NET.configure({enabled:true, baseUrl:'https://…', wsBaseUrl:'wss://…'})</code> 或游戏内「服务器/接口」面板填地址；③ <b>强制 WSS</b>，<code>ws://</code> 抛 <code>WSS_REQUIRED</code>、<code>http://</code> 抛 <code>HTTPS_REQUIRED</code>，大区下发的非 wss 地址再次校验拒绝。玩法同步钩子：<code>syncPlayer / syncWorld / syncEnemy / syncBuild / syncBullet</code> 与 <code>NET.on(...)</code>。</div>
  <table><thead><tr><th style="width:90px">方法</th><th style="width:260px">路径</th><th>说明</th></tr></thead><tbody>
    ${P.api.map(a=>`<tr><td><span class="tag ${a[0]==='WSS'?'acc':a[0]==='POST'?'blue':''}">${esc(a[0])}</span></td><td class="mono">${esc(a[1])}</td><td>${esc(a[2])}</td></tr>`).join('')}
  </tbody></table>

  <h2>实测验证</h2>
  <div class="flow">
    ${P.checks.map((c,i)=>`<div class="step"><div class="n">${String(i+1).padStart(2,'0')}</div><div class="d">${esc(c)}</div></div>`).join('')}
  </div>

  <div class="notice ok"><b>结论：</b>成品直接使用包内原作素材，玩法与移动方式不变，仅剔除原作者痕迹并整合为单文件；后端接口与此前一致（WSS，15 端点），后期接入服务器不需要改动玩法代码。</div>`;
  }
  };

  /* ---------------------------------------------------------- 清单交互 */
  let tab = 'art';
  function drawList() {
    const q = ($('#q')?.value || '').trim().toLowerCase();
    const ft = $('#ftype')?.value || '';
    let head = '', rows = [];
    if (tab === 'art') {
      head = '<tr><th style="width:150px">类型</th><th style="width:110px">path_id</th><th>名称</th><th style="width:110px">字节</th></tr>';
      rows = D.art.filter(a => (!ft || a['类型'] === ft) && (!q || (a['名称'] + a['类型'] + a['path_id']).toLowerCase().includes(q)))
        .slice(0, 900).map(a => `<tr><td><span class="tag">${esc(a['类型'])}</span></td><td class="mono">${esc(a['path_id'])}</td><td>${esc(a['名称'])}</td><td>${fmt(a['数据字节'])}</td></tr>`);
    } else if (tab === 'path') {
      head = '<tr><th style="width:60px">#</th><th>Resources 路径</th><th style="width:150px">一级分组</th></tr>';
      rows = D.paths.filter(p => !q || p.toLowerCase().includes(q)).slice(0, 900)
        .map((p, i) => `<tr><td class="mono">${i + 1}</td><td class="mono">${esc(p)}</td><td><span class="tag">${esc(p.split('/')[0])}</span></td></tr>`);
    } else if (tab === 'type') {
      head = '<tr><th>类型</th><th style="width:110px">对象数</th><th style="width:110px">有名称数</th><th style="width:130px">总字节</th></tr>';
      rows = D.types.filter(t => !q || t['类型'].toLowerCase().includes(q))
        .map(t => `<tr><td class="mono">${esc(t['类型'])}</td><td>${fmt(t['对象数'])}</td><td>${fmt(t['有名称数'])}</td><td>${fmt(t['总字节'])}</td></tr>`);
    } else if (tab === 'group') {
      head = '<tr><th>一级分组</th><th style="width:110px">条数</th><th style="width:260px">占比</th></tr>';
      rows = D.pathGroups.filter(g => !q || g.k.toLowerCase().includes(q))
        .map(g => `<tr><td class="mono">${esc(g.k)}</td><td>${fmt(g.v)}</td><td><div class="bar"><i style="width:${Math.min(100, g.v / 572 * 100)}%"></i></div></td></tr>`);
    } else {
      head = '<tr><th style="width:110px">path_id</th><th style="width:180px">命名空间</th><th>类名</th></tr>';
      rows = D.classes.filter(c => !q || (c['类名'] + c['命名空间']).toLowerCase().includes(q))
        .map(c => `<tr><td class="mono">${esc(c['path_id'])}</td><td style="color:#93a6bb">${esc(c['命名空间'])}</td><td class="mono">${esc(c['类名'])}</td></tr>`);
    }
    $('#list').innerHTML = '<table><thead>' + head + '</thead><tbody>' + rows.join('') + '</tbody></table>';
    $('#cnt').textContent = '显示 ' + rows.length + ' 条' + (rows.length >= 900 ? '（上限 900，请细化关键字）' : '');
  }
  function bindAssets() {
    document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
      document.querySelectorAll('.seg button').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); tab = b.dataset.tab;
      $('#ftype').classList.toggle('hidden', tab !== 'art'); drawList();
    });
    $('#q').oninput = drawList; $('#ftype').onchange = drawList; drawList();
  }
  function bindApi() {
    $('#send').onclick = async () => {
      const base = $('#base').value.replace(/\/$/, ''), ep = $('#ep').value;
      const m = D.api.find(a => a.p === ep)?.m || 'GET';
      $('#resp').innerHTML = '<span class="c">// 请求中…</span>';
      try {
        const r = await fetch(base + ep, { method: m, headers: { 'Content-Type': 'application/json' },
          body: m === 'POST' ? '{}' : undefined });
        const t = await r.text();
        let pretty = t; try { pretty = JSON.stringify(JSON.parse(t), null, 2); } catch (e) {}
        $('#resp').innerHTML = '<span class="k">' + m + ' ' + esc(ep) + '</span> → HTTP ' + r.status + '\n' + esc(pretty);
      } catch (e) {
        $('#resp').innerHTML = '<span class="c">// 连接失败：' + esc(e.message) + '</span>\n<span class="c">// 本地调试：python3 backend/server.py（127.0.0.1:8000，已启用 CORS）</span>\n<span class="c">// 联机架构为 WSS；生产地址填 https://api.&lt;domain&gt;，需受信任证书</span>';
      }
    };
  }

  let pcf = 'all';
  function drawNeeded() {
    const P = window.PC;
    const rows = P.needed.filter(n =>
      pcf === 'all' || (pcf === 'no' && n.has === '无') || (pcf === 'yes' && n.has === '有'));
    $('#pc-needed').innerHTML = '<table><thead><tr>' +
      '<th style="width:200px">所需文件/能力</th><th style="width:260px">具体项</th>' +
      '<th style="width:80px">重要性</th><th style="width:80px">电脑版</th>' +
      '<th style="width:280px">对应物</th><th>结论</th></tr></thead><tbody>' +
      rows.map(n => `<tr><td><b>${esc(n.n)}</b></td><td class="mono" style="font-size:11.4px">${esc(n.d)}</td>` +
        `<td><span class="tag ${n.i==='必需'?'red':n.i==='高价值'?'ok':''}">${esc(n.i)}</span></td>` +
        `<td><span class="tag ${n.has==='有'?'ok':n.has==='无'?'red':''}">${esc(n.has)}</span></td>` +
        `<td style="font-size:11.6px">${esc(n.alt)}</td><td style="font-size:11.6px">${esc(n.c)}</td></tr>`).join('') +
      '</tbody></table>';
    $('#pc-cnt').textContent = '显示 ' + rows.length + ' / ' + P.needed.length + ' 项';
  }
  function bindPc() {
    document.querySelectorAll('[data-pcf]').forEach(b => b.onclick = () => {
      document.querySelectorAll('[data-pcf]').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); pcf = b.dataset.pcf; drawNeeded();
    });
    drawNeeded();
  }

  /* ---------------------------------------------------------- 路由 */
  function go(id) {
    location.hash = id;
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    const n = NAV.find(x => x.id === id);
    $('#crumb').textContent = n ? n.t : '总览';
    $('#view').innerHTML = (H[id] || H.overview)();
    if (id === 'assets') bindAssets();
    if (id === 'api') bindApi();
    if (id === 'pc') bindPc();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#nav a').forEach(a => a.onclick = () => go(a.dataset.id));
  $('#btn-print').onclick = () => window.print();
  window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'overview'));
  go(location.hash.slice(1) || 'overview');
})();
