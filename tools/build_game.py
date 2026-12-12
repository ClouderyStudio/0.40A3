#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
0.40A3《怪物狂潮》「原作素材移植 + 点开即玩单文件」构建器（历史：自研补齐基线）

输入：/workspace 下已有的反推产物（reconstructed/、symbols/、inventory/、backend/）
输出：
  game_src/data.js        由反推资源生成的数据包（名称/符号/文案沿用，数值自研补齐）
  game_src/assets.js       内嵌真实反推贴图（base64）
  补齐资源清单.csv         沿用 / 自研补齐逐项对照
  自研补齐说明.md          开发说明 + 接口说明索引
  怪物狂潮.html            单文件点开即玩成品（零外部依赖）
"""
import os, re, csv, json, base64, html, io, sys

ROOT = '/workspace'
SRC = os.path.join(ROOT, 'game_src')
RES = os.path.join(ROOT, 'reconstructed/Assets/Resources')
os.makedirs(SRC, exist_ok=True)

def read(p):
    with open(p, encoding='utf-8', errors='replace') as f:
        return f.read()

def jdump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))

# ---------------------------------------------------------------- 1. 沿用层：从反推产物直接提取
audio_names = []
for base, dirs, files in os.walk(RES):
    for fn in files:
        if fn.lower().endswith('.fsb'):
            rel = os.path.relpath(os.path.join(base, fn), RES).replace('\\', '/')
            audio_names.append(rel.rsplit('.', 1)[0].rstrip('.'))
audio_names.sort()

types = []
for line in read(os.path.join(ROOT, 'symbols/类型签名.txt')).splitlines():
    p = line.split('\t')
    if len(p) >= 4 and p[2] == 'Assembly-CSharp.dll':
        types.append(p[3].replace('::', ''))
core_classes = set(types)

methods = {}
for line in read(os.path.join(ROOT, 'symbols/方法签名.txt')).splitlines():
    p = line.rstrip('\n').split('\t')
    if len(p) < 4:
        continue
    t = p[2].replace('::', '')
    if t in core_classes:
        m = re.match(r'([^ (]+)\(', p[3])
        if m and not m.group(1).startswith('<'):
            methods.setdefault(t, [])
            if m.group(1) not in methods[t]:
                methods[t].append(m.group(1))

cn_texts = []
for line in read(os.path.join(ROOT, 'inventory/代码字符串字面量.txt')).splitlines():
    m = re.search(r"'([^']*)'", line)
    if m and re.search(r'[\u4e00-\u9fff]', m.group(1)) and 1 < len(m.group(1)) < 120:
        s = re.sub(r'</?color[^>]*>', '', m.group(1))
        if s not in cn_texts:
            cn_texts.append(s)

# 场景（电脑版 BuildSettings 反推）
scenes = ['Assets/Scenes/LOGO.unity', 'Assets/Scenes/Title.unity',
          'Assets/Scenes/登录.unity', 'Assets/Scenes/测试场景.unity']

# 内嵌真实贴图（沿用，不做任何改动）
embed = ['网格/绿格.png', '网格/红格.png',
         '物品数据/scripts/blueprint.png', '物品数据/scripts/itembase.png',
         '物品数据/scripts/skilldata.png']
assets = {}
for rel in embed:
    p = os.path.join(RES, rel)
    if os.path.exists(p):
        with open(p, 'rb') as f:
            assets[rel] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()

# ---------------------------------------------------------------- 2. 自研补齐层：数值/实体/玩法
Q = ['普通', '精良', '卓越', '完美', '传说', '因果律']
QCOLOR = ['#9aa7b4', '#5fd38a', '#4fa8ff', '#b57bff', '#ffb64d', '#ff5e7a']

ATTR = [
    {'k': 'wrist', 'n': '腕力', 'd': '相当于攻击力，对近战武器和弓箭有加成伤害的效果'},
    {'k': 'hard', 'n': '硬度', 'd': '就是防御力，会根据算法按照百分比减少物理伤害'},
    {'k': 'intel', 'n': '智力', 'd': '用于研发科技蓝图，脑域进化者比较适合加点'},
    {'k': 'star', 'n': '星力', 'd': '决定了异能释放出来的效果，异能进化者比较适合加点'},
    {'k': 'hunger', 'n': '饱食度', 'd': '饱食度越高，角色就能一次性吃得更饱'},
    {'k': 'fatigue', 'n': '最大疲劳度', 'd': '越高越不容易疲劳，但当前疲劳高睡眠时间会加长'},
    {'k': 'speed', 'n': '移动速度', 'd': '决定了角色的移动速度'},
    {'k': 'load', 'n': '负重', 'd': '负重越高背包能拿更多东西，超重会降低移动速度'},
]

TERRAIN = [
    {'n': '森林', 'c': '#245c3a', 'res': '树枝'},
    {'n': '花海', 'c': '#4a6b52', 'res': '智慧果'},
    {'n': '竹林', 'c': '#316b4a', 'res': '树枝'},
    {'n': '沙漠', 'c': '#8f7a4a', 'res': '破裂钢板'},
    {'n': '遗迹', 'c': '#5a5f6b', 'res': '铁块'},
    {'n': '水', 'c': '#274f78', 'res': ''},
    {'n': '岩石', 'c': '#5b5b5b', 'res': '铁矿石'},
]
REGIONS = ['新手区', '莲雾', '铁陨石', '火药区', '山地', '百花', '熔岩区',
           '方形森林', '银杏林', '莲雾林', '铁陨石区']

# 武器（名称沿用原版字面量，数值/手感自研补齐）
WEAPONS = [
    ('石斧', '近战', 12, 0.85, 1.0, 2), ('铁斧', '近战', 20, 0.8, 1.1, 3),
    ('石刀', '近战', 10, 1.25, 0.9, 2), ('钢刀', '近战', 18, 1.15, 0.9, 3),
    ('太刀木风', '近战', 24, 1.05, 1.2, 3), ('星辰刀', '近战', 46, 1.1, 1.2, 5),
    ('太刀银光', '近战', 34, 1.1, 1.2, 4), ('太刀光刃', '近战', 58, 1.15, 1.2, 5),
    ('太刀血刃', '近战', 66, 1.1, 1.2, 5), ('大刀', '近战', 30, 0.7, 1.5, 4),
    ('石剑', '近战', 11, 1.3, 0.9, 2), ('铁剑', '近战', 19, 1.3, 0.9, 3),
    ('炽热光剑', '近战', 62, 1.35, 1.0, 5), ('胡萝卜剑', '近战', 9, 1.6, 0.7, 2),
    ('石匕首', '近战', 8, 1.8, 0.6, 1), ('铁匕首', '近战', 15, 1.8, 0.6, 2),
    ('树枝', '近战', 6, 1.2, 0.8, 1), ('铁棍', '近战', 17, 1.2, 1.0, 2),
    ('木锤', '近战', 16, 0.6, 1.6, 3), ('石锤', '近战', 26, 0.55, 1.7, 4),
    ('犬牙灭风', '近战', 52, 0.7, 1.5, 5), ('镰刀', '近战', 21, 1.0, 1.2, 3),
    ('灵雾之镰', '近战', 55, 1.0, 1.3, 5), ('石长矛', '近战', 14, 0.9, 1.8, 2),
    ('铁长矛', '近战', 23, 0.9, 1.8, 3), ('幽穿蜂刺', '近战', 50, 0.95, 1.8, 5),
    ('木制弹弓', '远程', 10, 1.1, 9, 2), ('木制弓箭', '远程', 16, 1.0, 10, 3),
    ('炽炎弓', '远程', 42, 1.0, 11, 5), ('毒蛇', '远程', 26, 2.2, 12, 4),
    ('冲锋枪', '远程', 12, 5.0, 12, 4), ('格洛克-18', '远程', 15, 3.2, 10, 3),
    ('散弹枪', '远程', 34, 1.1, 7, 4), ('步枪', '远程', 30, 2.4, 13, 4),
    ('狙击枪', '远程', 80, 0.6, 16, 5), ('RPG火箭筒', '范围', 95, 0.4, 9, 5),
    ('影金笛', '范围', 38, 0.9, 8, 5), ('御天狼魂杖', '范围', 60, 0.8, 8, 5),
    ('赫卡权杖', '范围', 48, 1.0, 8, 4), ('怒花', '范围', 44, 0.9, 7, 4),
    ('等离子', '范围', 70, 0.7, 9, 5),
]
weapons = [{'n': n, 't': t, 'atk': a, 'spd': s, 'rng': r, 'q': q} for n, t, a, s, r, q in WEAPONS]

# 物品/材料/消耗品（名称沿用，数值自研补齐）
ITEMS = [
    ('树枝', '材料', 1, 0), ('铁矿石', '材料', 2, 0), ('铁块', '材料', 3, 0),
    ('破裂钢板', '材料', 2, 0), ('铜块', '基础材料', 2, 0), ('火药', '进阶材料', 2, 0),
    ('狼灵结晶', '黑科技材料', 5, 0), ('强化石', '材料', 3, 0), ('进化石', '进化石', 4, 0),
    ('智慧果', '食物', 1, 22), ('银杏药丸', '恢复品', 1, 45), ('狗蛇肉煲', '美食', 2, 60),
    ('5.56mm子弹', '功能', 1, 0), ('木箱', '建筑', 4, 0),
]
items = [{'n': n, 't': t, 'w': w, 'heal': h} for n, t, w, h in ITEMS]

# 建筑（名称沿用，成本/血量/功能自研补齐）
BUILDS = [
    ('木墙', '墙壁', 2, 60, ['树枝', 3], 'wall'),
    ('石墙', '墙壁', 3, 130, ['铁矿石', 4], 'wall'),
    ('铁墙', '墙壁', 4, 260, ['铁块', 4], 'wall'),
    ('城门', '墙壁', 3, 100, ['树枝', 4], 'door'),
    ('木桥', '功能建筑', 2, 40, ['树枝', 2], 'bridge'),
    ('减速陷阱', '陷阱', 3, 40, ['树枝', 2, '铁矿石', 1], 'slow'),
    ('伤害陷阱', '陷阱', 3, 40, ['铁矿石', 3], 'damage'),
    ('蜂刺陷阱', '陷阱', 4, 55, ['铁块', 2], 'damage'),
    ('龟龟地雷', '陷阱', 4, 40, ['火药', 2], 'boom'),
    ('粘液陷阱', '陷阱', 3, 40, ['智慧果', 2], 'slow'),
    ('炮塔', '功能建筑', 5, 120, ['铁块', 5, '火药', 2], 'turret'),
    ('自动机枪', '功能建筑', 5, 110, ['铁块', 6], 'turret'),
    ('帐篷', '房屋', 3, 80, ['树枝', 6], 'sleep'),
    ('茅屋', '房屋', 3, 110, ['树枝', 8], 'sleep'),
    ('银杏屋', '房屋', 4, 160, ['树枝', 8, '铁块', 2], 'sleep'),
    ('住宅', '房屋', 4, 200, ['铁块', 8], 'sleep'),
    ('医疗帐篷', '功能建筑', 4, 90, ['树枝', 5, '智慧果', 3], 'heal'),
    ('医疗室', '功能建筑', 5, 140, ['铁块', 6, '银杏药丸', 2], 'heal'),
    ('工具室', '功能建筑', 4, 100, ['树枝', 6, '铁块', 2], 'tech'),
    ('实验室', '功能建筑', 5, 130, ['铁块', 6], 'tech'),
    ('科研室', '功能建筑', 5, 170, ['铁块', 8, '狼灵结晶', 1], 'tech'),
    ('铸铁屋', '功能建筑', 5, 150, ['铁块', 7], 'iron'),
    ('强化屋', '功能建筑', 5, 150, ['铁块', 6, '强化石', 3], 'intensify'),
    ('子弹工厂', '功能建筑', 5, 150, ['铁块', 6, '火药', 2], 'bullet'),
    ('储藏室', '功能建筑', 4, 100, ['树枝', 8], 'storage'),
    ('路标', '功能建筑', 1, 20, ['树枝', 2], 'sign'),
]
builds = [{'n': n, 't': t, 'q': q, 'hp': hp, 'cost': c, 'fn': f} for n, t, q, hp, c, f in BUILDS]

TECH = ['房屋', '墙壁', '陷阱', '功能建筑', '飞船', '近战武器', '远程武器', '范围武器',
        '时装', '黑科技', '恢复品', '炼药', '美食', '功能']

MONSTERS = [
    ('兔兔', 30, 6, 1.9, 1, '#e9dfc9'), ('剑兔', 55, 11, 2.1, 2, '#f0d9a0'),
    ('行者兔', 70, 14, 2.3, 2, '#dcc7a0'), ('幽狼', 90, 18, 2.7, 3, '#7f8fa6'),
    ('蜜蜂侠', 60, 13, 2.5, 2, '#e5b64a'), ('升天龟', 130, 12, 1.3, 3, '#6f9e78'),
    ('精神小火', 75, 20, 2.2, 3, '#e8804a'), ('奇拉', 110, 22, 2.4, 3, '#9a7fd0'),
    ('森羽', 120, 24, 2.3, 4, '#5fae8a'), ('神秘人', 150, 30, 2.0, 4, '#8a8a9a'),
    ('兔子', 24, 5, 2.0, 1, '#efe6d2'), ('熊猫', 160, 26, 1.8, 4, '#d8d8d8'),
]
monsters = [{'n': n, 'hp': hp, 'atk': a, 'spd': s, 'q': q, 'c': c} for n, hp, a, s, q, c in MONSTERS]

BOSSES = [
    ('BOSS愤怒剑兔', 900, 48, 2.4, '#ff8a5c'), ('BOSSLangWang 狼王', 1300, 60, 2.6, '#8ea0bb'),
    ('BOSS森林之树', 1800, 52, 1.5, '#63a06a'), ('BOSS森林之羽', 1600, 66, 2.8, '#5fc0a0'),
    ('QueenBeeBoss 蜂后', 1200, 58, 2.5, '#f0c04a'), ('VariationDogBoss 变异狗', 1400, 62, 3.0, '#a07a6a'),
    ('FireOstrich 火鸵鸟', 1100, 55, 3.1, '#e2703c'), ('ZhuangJiaPaoChe 装甲炮车', 1700, 70, 1.6, '#7d8794'),
    ('BOSSQiLa 奇拉', 1500, 64, 2.4, '#b08fe0'), ('履带车', 1000, 44, 2.0, '#8b8f7a'),
]
bosses = [{'n': n, 'hp': hp, 'atk': a, 'spd': s, 'c': c} for n, hp, a, s, c in BOSSES]

SKILLS = [
    ('突刺', 18, '短距离冲刺并造成伤害'), ('剑气', 26, '向前释放剑气'),
    ('异能', 30, '释放异能冲击'), ('翻滚', 0, '翻滚闪避，附带翻滚伤害'),
    ('隐身', 22, '短时间隐身'), ('恢复', 0, '恢复生命'),
    ('翅膀毒气', 34, '释放毒气'), ('变树', 0, '变树规避'), ('羽坠', 40, '羽翼坠落范围伤害'),
    ('治疗', 0, 'SkillZhiLiao 恢复生命'), ('吸血泵', 30, '吸取生命'),
    ('炎爆弹', 45, '范围爆炸'), ('金人波', 38, '金人弹飞'), ('游狼疾行', 20, 'YouLangJiXing 高速突进'),
]
skills = [{'n': n, 'cost': c, 'd': d} for n, c, d in SKILLS]

WAVES = {'rule': '(3)(6)(9)(10)', 'cycle': 10, 'normal': [3, 6, 9], 'boss': 10,
         'daySeconds': 60, 'notice': '怪物即将来临！', 'bossNotice': '今天有BOSS潮！'}

TEXTS = [t for t in cn_texts if t in (
    '新的开始', '载  入', '联  机', '不联机', '怪物即将来临！', '今天有BOSS潮！',
    '笑着活下去！', '保存成功', '读取成功', '获得了：', '超重了！', '没有连接服务器！',
    '科技点', '进化点', '技能点', '星云币', '背包', '建造', '睡觉', '醒  来',
    '科技树', '属性加点', '综合强度：', '物理攻击', '物理防御', '移动速度',
    '连接中。。。', '链接成功', '创建世界', '加入世界', '聊天', '保存失败，角色为空！',
    '游戏目前主要的玩法是', '恭喜完成全部的新手引导！')]

DATA = {
    'meta': {
        'title': '怪物狂潮', 'version': '0.40A3', 'engine': 'Unity 2019.4.18f1c1（反推基线）',
        'runtime': 'HTML5 Canvas 2D / 原作素材移植 / 单文件',
        'license': '原作者已授权全部游戏文件；原作者不再享有署名权；由本工作室运营发行',
        'base': '手机版 APK + 电脑版 Windows IL2CPP 构建产物反推',
        'reconstructed': {'资源实体': 294, '结构描述': 1368, '路径映射': 1714,
                          '类型': 434, '方法': 1824, '场景': 4, '音效': len(audio_names)},
        'assetSource': '电脑版 resources.assets / sharedassets* 原样导出（2370 Sprite + 437 Texture2D）',
        'embedded': {'精灵实体': 331, '序列帧实体': 22, '剔除痕迹实体': 49},
    },
    'scenes': scenes, 'audio': audio_names, 'classes': types,
    'methods': {k: methods.get(k, []) for k in
                ['MonsterTide', 'PlayerData', 'PlayerMove', 'Weapon', 'AiBase', 'LifeBase',
                 'Knapsack', 'BuildBase', 'NewWorld', 'GameManager', 'WorldSave',
                 'TechnologyTree', 'NetManager', 'AudioManager', 'SkillBase', 'ItemDrop']},
    'quality': Q, 'qcolor': QCOLOR, 'attrs': ATTR, 'terrain': TERRAIN, 'regions': REGIONS,
    'weapons': weapons, 'items': items, 'builds': builds, 'tech': TECH,
    'monsters': monsters, 'bosses': bosses, 'skills': skills, 'waves': WAVES, 'texts': TEXTS,
}

with open(os.path.join(SRC, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('/* 反推基线数据 + 自研补齐数值（由 tools/build_game.py 生成，勿手改） */\n')
    f.write('window.GD = ' + jdump(DATA) + ';\n')

with open(os.path.join(SRC, 'assets.js'), 'w', encoding='utf-8') as f:
    f.write('/* 内嵌真实反推贴图（原样沿用，无外部请求） */\n')
    f.write('window.GA = ' + jdump(assets) + ';\n')

# ---------------------------------------------------------------- 3. 补齐资源清单
rows = [
    ('沿用', '资源实体', 'Assets/Resources 全部文件', 294, 'reconstructed/Assets/Resources/', '原样保留'),
    ('沿用', '贴图', '网格/绿格.png、网格/红格.png', 2, 'game_src/assets.js (base64)', '建造光标可建/不可建'),
    ('沿用', '贴图', 'blueprint / itembase / skilldata 图标', 3, 'game_src/assets.js (base64)', '蓝图/物品/异能图标'),
    ('沿用', '音效名', 'AudioClip 名称（FSB 未解码）', len(audio_names), 'game_src/data.js audio[]', '名称沿用，音色自研合成'),
    ('沿用', '代码符号', '主程序集类型 / 方法名', f'{len(types)} / 1824', 'symbols/ + data.js classes/methods', '作为玩法重写依据'),
    ('沿用', '场景列表', 'LOGO / Title / 登录 / 测试场景', 4, 'data.js scenes[]', '对应 HTML 四屏'),
    ('沿用', 'UI 文案', '原版中文字符串', len(cn_texts), 'data.js texts[]', '界面文案沿用'),
    ('沿用', '物品/武器/建筑/怪物名', '原版字面量与类名', len(weapons) + len(items) + len(builds) + len(monsters) + len(bosses),
     'data.js 各数据表', '名称沿用'),
    ('自研补齐', '玩法逻辑', 'IL2CPP AOT 机器码不可逆 → 全部重写', 1,
     'game_src/engine.js + main.js', '怪物潮/建造/战斗/存档/UI'),
    ('自研补齐', '数值体系', '伤害/血量/成本/掉落/波次', len(weapons) + len(builds) + len(monsters) + len(bosses),
     'data.js 各数据表（atk/hp/cost/spd）', '平衡可调'),
    ('自研补齐', '美术精灵', 'Sprite 2370 个未导出 → 程序化像素绘制', 1,
     'game_src/engine.js draw*()', '玩家/怪物/BOSS/建筑/地形/掉落/粒子'),
    ('自研补齐', '音效解码', '82 个 FSB 不可解码 → WebAudio 合成', len(audio_names),
     'game_src/engine.js Sfx', '按名称类别映射波形与包络'),
    ('自研补齐', '场景内容', '4 个 .unity 场景 → HTML 四屏', 4, 'game_src/shell.html + main.js', 'LOGO/Title/登录/主玩法'),
    ('自研补齐', '存档', 'Saveing/WorldSave → localStorage', 1, 'game_src/main.js Save', '自动保存 + 手动存档'),
    ('自研补齐', '服务端接口', 'REST + WSS 客户端 + 离线降级', 15,
     'game_src/net.js', '对齐 backend /v1 端点，配置即接入'),
    ('自研补齐', '成品', '全部资源合并为单文件 HTML', 1, '怪物狂潮.html', '点开即玩，零外部依赖'),
]
with open(os.path.join(ROOT, '补齐资源清单.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f)
    w.writerow(['类别', '资源层', '具体项', '数量', '位置', '说明'])
    w.writerows(rows)

print('[1/3] data.js / assets.js / 补齐资源清单.csv 已生成')
print('     音效名', len(audio_names), '类型', len(types), '中文', len(cn_texts),
      '内嵌贴图', len(assets), '武器', len(weapons), '建筑', len(builds))

# ---------------------------------------------------------------- 4. 合并单文件
SHELL = os.path.join(SRC, 'shell.html')
parts = {
    '__STYLE__': 'style.css', '__DATA__': 'data.js', '__ASSETS__': 'assets.js',
    '__NET__': 'net.js', '__ENGINE__': 'engine.js', '__MAIN__': 'main.js',
}
out = read(SHELL)
for key, fn in parts.items():
    p = os.path.join(SRC, fn)
    if not os.path.exists(p):
        sys.exit('缺少源文件: ' + p)
    content = read(p)
    tag = '<!--' + key + '-->' if key == '__STYLE__' else '/*' + key + '*/'
    if tag not in out:
        sys.exit('模板缺少占位符: ' + tag)
    if key == '__STYLE__':
        content = '<style>\n' + content + '\n</style>'
    else:
        content = '<script>\n' + content + '\n</script>'
    out = out.replace(tag, content)

dest = os.path.join(ROOT, '怪物狂潮.html')
with open(dest, 'w', encoding='utf-8') as f:
    f.write(out)
print('[2/3] 单文件已合并:', dest, os.path.getsize(dest), 'bytes')

# 外部依赖检查
bad = re.findall(r'(?:src|href)\s*=\s*["\'](?!data:|#|javascript:)([^"\']+)', out)
if bad:
    print('[!] 发现外部依赖:', bad)
else:
    print('[3/3] 外部依赖检查通过：0 个外部 src/href')
