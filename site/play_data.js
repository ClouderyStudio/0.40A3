/* 第 11 页数据 · 原作素材移植与点开即玩成品 */
window.PLAY = {
  "meta": {
    "file": "怪物狂潮.html", "size": "2.27 MB", "deps": "0 个外部请求",
    "runtime": "HTML5 Canvas 2D / 原作素材移植", "build": "2026-12-12 19:41", "baseline": "Unity 2019.4.18f1c1 反推工程（保留）",
    "src": "game_src/", "builder": "tools/build_original_html.py",
    "license": "原作者已授权全部游戏文件且不再享有署名权，由本工作室运营发行"
  },
  "stats": [
    { "k": "原包导出精灵", "v": 2370, "d": "逐帧 PNG，原样未改一个像素" },
    { "k": "原包导出贴图", "v": 437, "d": "图集与 UI 原图，共 34.8 MB" },
    { "k": "内嵌精灵实体", "v": 331, "d": "含 22 组原作序列帧动画" },
    { "k": "剔除痕迹实体", "v": 49, "d": "LOGO / 开局 CG 小人 / 渠道 / 人名" },
    { "k": "实体→精灵映射", "v": 117, "d": "武器、建筑、怪物、地形、物品" },
    { "k": "预留接口", "v": 15, "d": "REST 13 + WSS 2，与 /v1/* 对齐" }
  ],
  "layers": [
    { "k": "原作素材", "n": "精灵 / 贴图", "v": "2370 + 437 张", "d": "resources.assets / sharedassets* 直接导出" },
    { "k": "原作素材", "n": "名称 / 文案 / 场景", "v": "1714 路径 / 1049 中文 / 4 场景", "d": "沿用原包字面量与 BuildSettings" },
    { "k": "原作玩法", "n": "虚拟摇杆移动", "v": "VirtualRocker / Joystick", "d": "左摇杆拖动 + 镜头跟随，WASD 等价映射" },
    { "k": "原作玩法", "n": "战斗 / 世界 / 怪物潮", "v": "辅助瞄准 · 自动地形 · (3)(6)(9)(10)", "d": "按 1824 方法签名与 1368 结构描述复刻" },
    { "k": "移植复刻", "n": "渲染 / 输入层", "v": "game_src/engine.js", "d": "用真实精灵分层组合角色与场景" },
    { "k": "移植复刻", "n": "数值表", "v": "game_src/data.js", "d": "IL2CPP AOT 机器码不可逆，具体数值可调" },
    { "k": "移植复刻", "n": "音效 / 存档 / UI", "v": "WebAudio / localStorage / 12 面板", "d": "FSB 不可解码，按 82 个原作音效名合成音色" },
    { "k": "痕迹剔除", "n": "开局小人 / 渠道 / 人名", "v": "49 个实体 + 原作者文案", "d": "不进入成品，清单可查" }
  ],
  "map": [
    ["PlayerMove / PlayerData / PlayerSave", "摇杆移动、属性、等级/疲劳/饱食、存档"],
    ["Weapon / BulletBase / AutoAttackWeapon", "辅助瞄准、近战扇形、远程子弹、炮塔"],
    ["AiBase / LifeBase / EnemyManeger", "A* 式追击、攻击建筑、陷阱减速、死亡掉落"],
    ["MonsterTide / MonsterTideData", "spawnWave()，(3)(6)(9)(10) 波次，第 10 天 BOSS 潮"],
    ["BuildBase / BuildManager / TechnologyTree", "绿格/红格原作精灵光标、14 类科技树"],
    ["Knapsack / ItemBase / ItemDrop", "背包、负重、掉落拾取、使用"],
    ["SkillBase / SkillData / LearnSkill", "异能释放、学习、升阶"],
    ["Sleep / SleepUI / BulletRoom / IronRoom", "睡觉恢复与 7 类功能房间"],
    ["NetManager / BuildNetManager / ChatGui", "net.js 接口层 + 聊天/房间 WSS（未改动）"]
  ],
  "api": [
    ["GET", "/v1/health", "健康检查"], ["POST", "/v1/auth/guest", "游客鉴权"],
    ["GET", "/v1/config", "下发配置"], ["GET", "/v1/regions", "WSS 大区"],
    ["GET", "/v1/rooms", "房间列表"], ["POST", "/v1/rooms", "创建世界"],
    ["GET", "/v1/rooms/{rid}", "房间详情"], ["POST", "/v1/rooms/{rid}/join", "加入房间"],
    ["DELETE", "/v1/rooms/{rid}/leave", "离开房间"], ["POST", "/v1/matchmaking/random", "随机匹配"],
    ["GET", "/v1/assets/manifest", "远端资源清单"], ["GET", "/v1/assets/{id}", "拉取资源"],
    ["POST", "/v1/assets/report", "资源上报"], ["WSS", "/v1/ws/chat", "聊天室"],
    ["WSS", "/v1/ws/room", "联机房间"]
  ],
  "checks": [
    "331 个原作精灵内嵌、49 个痕迹实体剔除、117 条实体映射",
    "原作摇杆（AllAxis_Ridged / Handle_Plain）常驻，鼠标/触摸拖动移动生效",
    "四屏流程、近战/远程战斗、异能、掉落拾取、原作精灵建造光标",
    "科技树解锁、睡觉、功能房间、存档读档",
    "第 3 天普通潮、第 10 天 BOSS 潮（含血条）按原版规律生成",
    "HTTPS/WSS 强校验、离线降级、15 端点注册（net.js 未改动）",
    "地形按区域成片生成（草地/森林/竹林/岩石/沙漠/遗迹/湖泊），不再逐格斑驳",
    "快捷栏与技能栏改用原作武器精灵图标，分层角色比例校正为 44px",
    "移动三通道：摇杆（180px 热区）/ 按住画面拖动 / WASD·方向键，触摸与鼠标一致",
    "Chromium file:// 实测：移动 11 项 + 全量 41 项全通过、0 页面错误、0 外部网络请求"
  ]
};
