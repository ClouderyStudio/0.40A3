# 反推符号表（IL2CPP v24 明文元数据）

来源：电脑版 `怪物狂潮_Data/il2cpp_data/Metadata/global-metadata.dat`（4,668,452 字节，sanity `0xFAB11BAF`，version 24）。
交叉校验：32,193 个方法的 `declaringType` 全部落在 5,114 个有效类型索引内；参数总数 34,867 与参数表条目数吻合。

| 文件 | 内容 | 规模 |
|---|---|---|
| `类型签名.txt` | `index / token / 程序集 / ns::类名 / 方法数` | 5,114 行 |
| `方法签名.txt` | `index / token / 所属类型 / 方法名(参数名…) / retTypeIdx / flags / slot` | 32,193 行 |
| `字段签名.txt` | `index / token / 字段名 / typeIdx` | 21,417 行 |
| `程序集类型数.tsv` | 48 个程序集映像的类型数 | 48 行 |
| `il2cpp_dump.json.gz` | 完整反推 JSON（header / images / types / methods / fields / parameters） | 解压约 20 MB |

## 字段说明

- `token` 为 ECMA-335 metadata token（TypeDef `0x02xxxxxx`、MethodDef `0x06xxxxxx`、Field `0x04xxxxxx`）。
- `retTypeIdx` / `typeIdx` 是 `Il2CppType` 表索引，需配合 `GameAssembly.dll` 的
  `Il2CppMetadataRegistration.types` 才能解析成类型名；本表保留原值供后续 Il2CppDumper 使用。
- `flags` / `slot` 为 IL2CPP 方法标志与虚表槽位，可用于判断虚方法/接口实现。

## 用途

1. 把作者痕迹、"多云 / 特殊印记"候选、玩法类定位到具体类型与方法；
2. 与 `reconstructed/Assets/Scripts/Signatures/` 的可编译签名桩对照，逐项重写玩法逻辑；
3. 作为 `tools/patch_manifest.json` 改造点与 `verify_unchanged.py` 校验的符号级基线。
