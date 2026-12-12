#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从电脑版/手机版真实编译产物导出原作素材（不做任何美术改动）。

产出 /workspace/original_assets/：
  sprites/   逐精灵 PNG（resources.assets 2205 + sharedassets* 若干）
  textures/  逐贴图 PNG（图集与 UI 原图）
  原作素材清单.csv
  原作者痕迹剔除清单.csv
"""
import os, re, csv, sys, collections
import UnityPy

A = '/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d95-3ac421e3a000'
D = os.path.join(A, 'pc/ex/0.40A3电脑版/怪物狂潮_Data')
OUT = '/workspace/original_assets'
SP = os.path.join(OUT, 'sprites')
TX = os.path.join(OUT, 'textures')
os.makedirs(SP, exist_ok=True); os.makedirs(TX, exist_ok=True)

FILES = ['resources.assets', 'sharedassets0.assets', 'sharedassets1.assets',
         'sharedassets2.assets', 'sharedassets3.assets', 'globalgamemanagers.assets']

def safe(s):
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]', '_', str(s)).strip()
    return s[:90] or 'unnamed'

rows, seen = [], set()
for fn in FILES:
    p = os.path.join(D, fn)
    if not os.path.exists(p): continue
    env = UnityPy.load(p)
    for o in env.objects:
        t = o.type.name
        if t not in ('Sprite', 'Texture2D'): continue
        try:
            d = o.read(); im = d.image
            if not im or im.size[0] < 1 or im.size[1] < 1: continue
            name = getattr(d, 'm_Name', '') or ''
            key = (fn, o.path_id)
            if key in seen: continue
            seen.add(key)
            sub = SP if t == 'Sprite' else TX
            f = safe(name) + '_' + str(o.path_id) + '.png'
            fp = os.path.join(sub, f)
            im.save(fp)
            rows.append({'来源文件': fn, 'path_id': o.path_id, '类型': t, '名称': name,
                         '宽': im.size[0], '高': im.size[1], '字节': os.path.getsize(fp),
                         '文件': (('sprites/' if t == 'Sprite' else 'textures/') + f)})
        except Exception as e:
            print('skip', fn, o.path_id, str(e)[:80], file=sys.stderr)
    print(fn, 'done', len(rows), flush=True)

with open(os.path.join(OUT, '原作素材清单.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['来源文件','path_id','类型','名称','宽','高','字节','文件'])
    w.writeheader(); w.writerows(rows)

# 原作者 / 第三方平台痕迹（不进入成品）
MARKS = [
    ('LOGO / 开场 CG', 'sharedassets0.assets', 'LOGO 新 1', '原作者 LOGO 贴图'),
    ('LOGO / 开场 CG', 'sharedassets1.assets', '专区logo2 (1)', '渠道专区标识'),
    ('开场 CG / 小人动画', 'sharedassets1.assets', '第一镜序列帧 (1)', '开局 CG 第一镜（小人）'),
    ('开场 CG / 小人动画', 'sharedassets1.assets', '第3镜', '开局 CG 第三镜'),
    ('开场 CG / 小人动画', 'sharedassets1.assets', '第4镜序列帧', '开局 CG 第四镜'),
    ('开场 CG / 小人动画', 'sharedassets1.assets', '第二镜', '开局 CG 第二镜'),
    ('开场 CG / 小人动画', 'sharedassets1.assets', '登陆界面', '原登录界面底图'),
    ('署名 / 人名', 'resources.assets', 'sactx-64x64-Uncompressed-王小瑄合集-2be665a8', '图集名含人名'),
    ('署名 / 人名', 'resources.assets', '林浩头发', '角色部件含人名'),
    ('第三方标识', 'resources.assets', 'taptap眼睛(1)', 'TapTap 平台标识'),
    ('第三方标识', 'resources.assets', 'B站绅士帽', 'B 站平台标识'),
    ('文本痕迹', '代码字面量', '众所周知这是个网红游戏…和作者无关', '原作者免责声明'),
    ('文本痕迹', '代码字面量', 'Taptap或者好游快爆下载最新版本', '渠道推广文案'),
    ('文本痕迹', '代码字面量', '等待制作中，请持续关注抖音的每日进度', '原作者社媒引流'),
    ('文本痕迹', '代码字面量', '天王盖地虎', '联机房间暗号'),
]
with open(os.path.join(OUT, '原作者痕迹剔除清单.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f); w.writerow(['类别','来源','具体项','说明']); w.writerows(MARKS)

c = collections.Counter(r['类型'] for r in rows)
print('总导出', len(rows), dict(c))
print('sprites 目录', len(os.listdir(SP)), 'textures 目录', len(os.listdir(TX)))
print('总字节', sum(r['字节'] for r in rows))
