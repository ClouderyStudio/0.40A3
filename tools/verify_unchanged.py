#!/usr/bin/env python3
"""
verify_unchanged.py — 「游戏主体、玩法、未改动美术资源保持原样」校验

用法：
  # 1) 用解析阶段导出的清单作为基线（默认 inventory/）
  python tools/verify_unchanged.py --baseline inventory --after inventory   # 自测，应全绿

  # 2) 改造后重新导出清单到 after/ 目录，再对比
  python tools/verify_unchanged.py --baseline inventory --after after/ \
         --manifest tools/patch_manifest.json

检查项：
  1. 对象类型与数量一致（32,505）
  2. path_id 集合一致（不新增/删除对象）
  3. 名称一致
  4. 不在 replacements 中的对象，其数据字节数一致（proxy：像素替换也要求尺寸/格式一致）
  5. ResourceManager 路径表逐行一致（1,714 条）
  6. 代码字符串字面量集合一致（8,411 条，玩法/数值/提示文案不许增删）
  7. 主程序集类名集合一致（249 个类，玩法主体未改）
"""
import argparse
import csv
import json
import os
import sys

ART_TYPES = {"Texture2D", "Sprite", "SpriteAtlas", "Material", "Font",
             "AnimationClip", "AnimatorController", "AudioClip", "Mesh",
             "Shader", "RenderTexture", "Cubemap", "TextAsset"}


def load_csv(path):
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def load_lines(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read().splitlines()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--baseline", default="inventory")
    ap.add_argument("--after", default="inventory")
    ap.add_argument("--manifest", default="tools/patch_manifest.json")
    a = ap.parse_args()

    B, A = a.baseline, a.after
    problems = []
    checks = []

    def check(name, cond, detail=""):
        checks.append((name, bool(cond), detail))
        if not cond:
            problems.append(f"{name}: {detail}")

    # 1~3 对象清单（美术资源清单.csv 覆盖全部美术对象；对象类型统计.csv 覆盖总量）
    b_art = load_csv(os.path.join(B, "美术资源清单.csv"))
    a_art = load_csv(os.path.join(A, "美术资源清单.csv"))
    b_map = {r["path_id"] + "|" + r["类型"]: r for r in b_art}
    a_map = {r["path_id"] + "|" + r["类型"]: r for r in a_art}
    check("美术对象数量一致", len(b_art) == len(a_art), f"baseline={len(b_art)} after={len(a_art)}")
    check("美术 path_id/类型集合一致", set(b_map) == set(a_map),
          f"仅基线有={len(set(b_map)-set(a_map))} 仅改造后有={len(set(a_map)-set(b_map))}")
    name_diff = [k for k in b_map.keys() & a_map.keys() if b_map[k]["名称"] != a_map[k]["名称"]]
    check("资源名称一致", not name_diff, f"差异 {len(name_diff)} 项，样例 {name_diff[:5]}")

    b_stat = load_csv(os.path.join(B, "对象类型统计.csv"))
    a_stat = load_csv(os.path.join(A, "对象类型统计.csv"))
    bs = {r["类型"]: r for r in b_stat}
    as_ = {r["类型"]: r for r in a_stat}
    check("对象类型集合一致", set(bs) == set(as_), f"差异 {set(bs) ^ set(as_)}")
    total_b = sum(int(r["对象数"]) for r in b_stat)
    total_a = sum(int(r["对象数"]) for r in a_stat)
    check("对象总数一致", total_b == total_a, f"baseline={total_b} after={total_a}")

    # 4 非替换项数据大小一致
    repl = set()
    if os.path.isfile(a.manifest):
        m = json.load(open(a.manifest, encoding="utf-8"))
        repl = {str(x.get("pathId")) for x in m.get("replacements", []) if x.get("pathId") is not None}
    size_diff = []
    for k in b_map.keys() & a_map.keys():
        pid = a_map[k]["path_id"]
        if pid in repl:
            continue
        if b_map[k]["数据字节"] != a_map[k]["数据字节"]:
            size_diff.append((k, b_map[k]["数据字节"], a_map[k]["数据字节"]))
    check("未改美术资源字节数一致", not size_diff, f"差异 {len(size_diff)} 项，样例 {size_diff[:5]}")

    # 5 资源路径表
    bp, apth = load_lines(os.path.join(B, "资源路径表.txt")), load_lines(os.path.join(A, "资源路径表.txt"))
    check("资源路径表逐行一致", bp == apth, f"baseline={len(bp)} 行 after={len(apth)} 行")

    # 6 代码字符串字面量（玩法/数值/提示文案）
    bl, al = load_lines(os.path.join(B, "代码字符串字面量.txt")), load_lines(os.path.join(A, "代码字符串字面量.txt"))
    check("代码字符串字面量集合一致", set(bl) == set(al),
          f"baseline={len(bl)} after={len(al)} 新增={len(set(al)-set(bl))} 缺失={len(set(bl)-set(al))}")

    # 7 主程序集类名
    bc, ac = load_csv(os.path.join(B, "主程序集类名.csv")), load_csv(os.path.join(A, "主程序集类名.csv"))
    bset = {(r["命名空间"], r["类名"]) for r in bc}
    aset = {(r["命名空间"], r["类名"]) for r in ac}
    check("主程序集类名集合一致", bset == aset, f"baseline={len(bset)} after={len(aset)} 差异={bset ^ aset}")

    # 输出
    print("=" * 68)
    print("「保持原样」校验报告")
    print("=" * 68)
    for n, ok_, d in checks:
        print(f"  [{'PASS' if ok_ else 'FAIL'}] {n}" + (f"  — {d}" if d and not ok_ else ""))
    print("-" * 68)
    print(f"  替换项: {len(repl)}　检查项: {len(checks)}　失败: {len(problems)}")
    if problems:
        print("  结论: 回归失败。上述差异必须消除或显式加入 replacements。")
        return 1
    print("  结论: 通过。玩法主体与未改美术资源保持原样。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
