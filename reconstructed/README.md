# 反推构建工程骨架（0.40A3《怪物狂潮》）

由资料库交付的手机版 APK 与电脑版 Windows IL2CPP 构建产物**反推**而成，不依赖原作者源码工程。
Unity 引擎版本保持不变：**2019.4.18f1c1**。

## 已反推

| 层 | 产物 | 数量 |
|---|---|---|
| 资源实体 | `Assets/Resources/`（PNG / OBJ / FSB / TXT / TTF） | 294 文件 |
| 资源结构 | `Assets/_Reconstructed/objects/`（typetree JSON） | 1368 份 |
| 路径映射 | `路径映射表.csv` | 1714 条 |
| 工程设置 | `ProjectSettings/`（场景列表、Tag/Layer、版本） | 4 场景 |
| 包依赖 | `Packages/manifest.json` | 由 48 程序集推断 |
| 代码符号 | `Assets/Scripts/Signatures/*.cs` | 434 类型 / 1824 方法 |

## 硬约束（必须理解）

原包是 **IL2CPP AOT 编译产物**：C# 已被编译为 ARMv7（`libil2cpp.so`）与 x64（`GameAssembly.dll`）机器码，
**无法还原成 C# 源码，也无法跨平台转换为 WebAssembly**。因此：

- `Assets/Scripts/Signatures/` 只是**签名桩**（类名、方法名、参数名、token），不含实现；
- 要产出可运行的 Unity WebGL 网页游戏，必须按签名桩与结构描述**重写玩法逻辑**，再用 Unity Editor 切 WebGL 构建；
- 这一步不需要原作者，但属于"重制"而非"还原"。

## 建议路径

1. Unity Hub 安装 2019.4.18f1c1 + **WebGL Build Support**；
2. 用本目录作为工程根打开，Editor 会自动补 `Library/` 与缺失的 `.meta`；
3. 检查 `Assets/Resources/` 导入结果（FSB 音频需先解码为 WAV/OGG）；
4. 按 `Assets/Scripts/Signatures/` 与 `_Reconstructed/objects/` 逐项补写玩法；
5. 接入 `/workspace/unity/` 的 WSS 后端适配层与 `/workspace/webgl/` 承载页；
6. Build Target 切 WebGL，产出 `Build/*.unityweb` 放入 `webgl/Build/`。

详见 `/workspace/反推构建报告.md` 与 `/workspace/WebGL网页化方案.md`。
