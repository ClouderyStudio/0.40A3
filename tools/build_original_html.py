#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按原作素材移植为 HTML：从原包导出的真实精灵生成内嵌资源并合并单文件。

- 素材原样沿用（不做美术替换/绘制），仅剔除原作者与渠道痕迹
- 玩法与移动方式沿用原作（虚拟摇杆 / 俯视 2D / 辅助瞄准 / 建造网格 / 怪物潮）
- 后端接口层 net.js 保持不变（WSS，15 端点）
"""
import os, re, csv, json, base64, collections, sys

ROOT = '/workspace'
SRC = os.path.join(ROOT, 'game_src')
OUT = os.path.join(ROOT, 'original_assets')
rows = list(csv.DictReader(open(os.path.join(OUT, '原作素材清单.csv'), encoding='utf-8-sig')))
g = collections.defaultdict(list)
for r in rows:
    if r['类型'] == 'Sprite':
        g[re.sub(r'_\d+$', '', r['名称'])].append(r)

# ---- 原作者 / 渠道痕迹：不进入成品 ----
EXCLUDE = re.compile(r'taptap|B站|好游快爆|抖音|王小瑄|林浩|沫北|添一|阿琛|秋风|翰林|'
                     r'未命名作品|ezgif|专区logo|LOGO|第一镜序列帧|第3镜|第4镜序列帧|第二镜|登陆界面')
excluded = sorted(n for n in g if EXCLUDE.search(n))

def pick(a):
    for k in ('_0', '_1', '_2'):
        x = [r for r in a if r['名称'].endswith(k)]
        if x: return x[0]
    return sorted(a, key=lambda r: r['名称'])[0]

def durl(r):
    p = os.path.join(OUT, r['文件'])
    with open(p, 'rb') as f:
        return 'data:image/png;base64,' + base64.b64encode(f.read()).decode()

keep = {n: pick(a) for n, a in g.items() if n not in excluded}
GOA = {n: durl(r) for n, r in keep.items()}

# 主要实体多帧（原作序列帧动画，限制每实体 6 帧且单帧 < 40KB）
FRAME_ENTITIES = ['兔子怪改','剑兔动','狼','升天龟','蜂后','森林之羽','火鸵鸟','熊猫',
                  '装甲炮车','履带车修改','变异犬王','奇拉','3级骷髅蛇','兵蜂','变异蜂',
                  '金刚人','泡泡史莱姆','吸血虫','花莱姆','疾行1','足部动作','跑步烟尘2']
GOA_FRAMES = {}
for n in FRAME_ENTITIES:
    if n not in g or n in excluded: continue
    a = sorted([r for r in g[n] if int(r['字节']) < 40000], key=lambda r: r['名称'])[:6]
    if len(a) > 1: GOA_FRAMES[n] = [durl(r) for r in a]

# 实体别名：游戏数据表名称 → 原作精灵实体名
ALIAS = {
 '兔兔':'兔子怪改','兔子':'兔子怪改','剑兔':'剑兔动','行者兔':'剑兔动',
 '幽狼':'狼','蜜蜂侠':'兵蜂','升天龟':'升天龟','精神小火':'火鸵鸟',
 '奇拉':'奇拉','森羽':'森林之羽','神秘人':'神秘人斗篷','熊猫':'熊猫',
 'BOSS愤怒剑兔':'剑兔动','BOSSLangWang 狼王':'狼','BOSS森林之树':'银杏树',
 'BOSS森林之羽':'森林之羽','QueenBeeBoss 蜂后':'蜂后',
 'VariationDogBoss 变异狗':'变异犬王','FireOstrich 火鸵鸟':'火鸵鸟',
 'ZhuangJiaPaoChe 装甲炮车':'装甲炮车','BOSSQiLa 奇拉':'奇拉','履带车':'履带车修改',
 '骷髅蛇':'3级骷髅蛇','变异蜂':'变异蜂','兵蜂':'兵蜂','金刚人':'金刚人',
 '吸血虫':'吸血虫','泡泡史莱姆':'泡泡史莱姆','花莱姆':'花莱姆',
 # 武器
 '石斧':'石斧','铁斧':'铁斧','石刀':'石刀','钢刀':'钢刀','太刀木风':'木太刀',
 '星辰刀':'星辰刀图标','太刀银光':'银太刀','太刀光刃':'太刀 科幻光刃','太刀血刃':'太刀   血刃 御龙',
 '大刀':'钢刀','石剑':'石剑','铁剑':'铁剑','炽热光剑':'炽热光剑剑气','胡萝卜剑':'胡萝卜剑',
 '石匕首':'石匕首','铁匕首':'铁匕首','树枝':'木棍','铁棍':'铁棍','木锤':'木锤','石锤':'石锤',
 '犬牙灭风':'犬牙灭风','镰刀':'镰刀','灵雾之镰':'灵雾刃','石长矛':'石长矛','铁长矛':'铁矛',
 '幽穿蜂刺':'穿幽蜂刺','木制弹弓':'弹弓','木制弓箭':'木制弓箭','炽炎弓':'炽炎弓','毒蛇':'毒蛇',
 '冲锋枪':'AK-47','格洛克-18':'glock-18','散弹枪':'shotgun','步枪':'m24','狙击枪':'m24',
 'RPG火箭筒':'火箭炮','影金笛':'影金笛图标','御天狼魂杖':'御天狼魂杖','赫卡权杖':'赫卡权杖',
 '怒花':'怒花','等离子':'电磁炮','加特林':'加特林',
 # 建筑
 '木墙':'墙壁','石墙':'木石铁墙','铁墙':'木石铁墙','城门':'石门','木桥':'木桥',
 '减速陷阱':'粘液陷阱','伤害陷阱':'蜂刺陷阱','蜂刺陷阱':'蜂刺陷阱','龟龟地雷':'地雷',
 '粘液陷阱':'粘液陷阱','炮塔':'装甲炮车','自动机枪':'加特林',
 '帐篷':'帐篷','茅屋':'茅屋','银杏屋':'银杏屋','住宅':'实验室',
 '医疗帐篷':'医疗帐篷','医疗室':'医疗室','工具室':'工具室 1','实验室':'实验室',
 '科研室':'工业室','铸铁屋':'子弹工厂','强化屋':'强化屋','子弹工厂':'子弹工厂',
 '储藏室':'储藏室','路标':'路标','木箱':'木箱子',
 # 地形 / 区域
 '森林':'森林地皮','花海':'草地地皮','竹林':'草地(竹林)','沙漠':'沙漠地皮',
 '遗迹':'遗迹地皮','水':'水2','岩石':'矿石',
 # 物品
 '树枝':'木棍','铁矿石':'矿石','铁块':'铁甲盾','破裂钢板':'钢盾','铜块':'金币',
 '火药':'炎爆弹小','狼灵结晶':'狼灵结晶','强化石':'进化石图标+','进化石':'进化石图标+',
 '智慧果':'苹果(地图)','银杏药丸':'银杏药丸','狗蛇肉煲':'豆包','5.56mm子弹':'毒蛇',
}

# 生成内嵌资源
with open(os.path.join(SRC, 'assets_original.js'), 'w', encoding='utf-8') as f:
    f.write('/* 原包真实精灵（原样沿用，未做美术改动）· 由 tools/build_original_html.py 生成 */\n')
    f.write('window.GOA = ' + json.dumps(GOA, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('window.GOA_FRAMES = ' + json.dumps(GOA_FRAMES, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('window.GOA_ALIAS = ' + json.dumps(ALIAS, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('window.GOA_EXCLUDED = ' + json.dumps(excluded, ensure_ascii=False) + ';\n')

# 合并单文件（data.js 复用反推基线 + 原作名称，net.js 完全不动）
parts = [('__STYLE__', 'style.css'), ('__DATA__', 'data.js'), ('__ASSETS__', 'assets_original.js'),
         ('__NET__', 'net.js'), ('__ENGINE__', 'engine.js'), ('__MAIN__', 'main.js')]
s = open(os.path.join(SRC, 'shell.html'), encoding='utf-8').read()
for key, fn in parts:
    tag = '<!--' + key + '-->' if key == '__STYLE__' else '/*' + key + '*/'
    if tag not in s: sys.exit('模板缺少占位符 ' + tag)
    c = open(os.path.join(SRC, fn), encoding='utf-8').read()
    s = s.replace(tag, '<style>\n' + c + '\n</style>' if key == '__STYLE__' else '<script>\n' + c + '\n</script>')
dest = os.path.join(ROOT, '怪物狂潮.html')
open(dest, 'w', encoding='utf-8').write(s)

bad = re.findall(r'(?:src|href)\s*=\s*["\'](?!data:|#|javascript:)([^"\']+)', s)
print('内嵌精灵实体', len(GOA), '多帧实体', len(GOA_FRAMES), '剔除痕迹实体', len(excluded))
print('别名映射', len(ALIAS), '成品', dest, os.path.getsize(dest), 'bytes')
print('外部依赖', bad)
with open(os.path.join(ROOT, '原作素材内嵌映射.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f); w.writerow(['游戏实体','原作精灵实体','原作精灵文件','宽','高'])
    for k, v in ALIAS.items():
        r = keep.get(v)
        w.writerow([k, v, r['文件'] if r else '（无对应，使用回退）', r['宽'] if r else '', r['高'] if r else ''])
