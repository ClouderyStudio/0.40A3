# Unity WebGL 网页化方案（最终形态：HTML 网页，引擎不变）

> 前提：已获得原作者对**游戏全部文件**的授权，原作者不再享有署名权，本作品由本工作室运营与发行。
> 目标：**最终做成 HTML 网页的形式，游戏引擎不变**。
> 引擎不变的确切含义：仍由 **Unity 2019.4.18f1c1 / IL2CPP** 驱动，只把 **Build Target** 从 `Android / ARMv7` 切换到 `WebGL / WebAssembly`，不换引擎、不把玩法重写成 JavaScript/Canvas 游戏。

---

## 一、技术路径

Unity 同一份源码工程切换构建目标，即可产出由 HTML 承载页加载的网页版游戏：

```
Unity 源码工程（Assets/ + ProjectSettings/）
        │  Build Settings → WebGL（IL2CPP → WASM）
        ▼
index.html                     ← HTML 承载页（webgl/index.html 已提供）
TemplateData/                  ← 样式 / 进度条
Build/
  0.40A3.loader.js
  0.40A3.framework.js.unityweb
  0.40A3.data.unityweb          ← 由 data.unity3d 的同一批资源构建
  0.40A3.wasm.unityweb          ← 等价于原 libil2cpp.so 中的游戏逻辑
StreamingAssets/               ← 可选热更新资源
```

承载页调用 `createUnityInstance(canvas, config, onProgress)` 启动，创建后通过 `unityInstance.SendMessage` 把后端配置注入 `BackendGatewayWebGL`，再启动握手（health → guest → config → regions → assets/manifest）。**页面本身就是最终交付的 HTML 网页形式**。

---

## 二、必须重写的改动点（平台适配，不碰玩法主体）

WebGL 是浏览器沙箱，能力边界与 Android 不同。以下是"引擎不变"前提下**唯一需要重写**的部分，全部放在新增的自有适配层与 `.jslib` 插件中：

| 能力 | Android 原包 | WebGL 网页版 | 改动归属 |
|---|---|---|---|
| 游戏逻辑 | `libil2cpp.so` (ARMv7) | IL2CPP → `*.wasm.unityweb`，同一套 C# 逻辑 | 保持原样 |
| 资源包 | `assets/bin/Data/data.unity3d` | `*.data.unityweb`，同一资源构建 | 保持原样（仅 A–E 组按 `path_id` 替换美术） |
| WebSocket | `System.Net.WebSockets.ClientWebSocket` | **不支持**（浏览器无裸 socket） | `BackendWebSocket.jslib` 桥接浏览器原生 WebSocket |
| 线程 / Task | 可用 | **单线程**，无 `Thread`、部分 `Task` | `BackendGatewayWebGL` 协程 + 主线程回调 |
| HTTP | `UnityWebRequest` | `UnityWebRequest`（fetch/XHR），需 CORS | 后端 `CORSMiddleware` |
| 本地存档 | 文件 / PlayerPrefs | IndexedDB / PlayerPrefs | 引擎自动处理 |
| 广告 SDK | GDT / Pangle / TopOn native | 不可用（无 Java/native 层） | 改由 `GET /v1/config` 下发网页版功能开关 |
| Photon PUN2 | UDP/TCP socket | 需 WSS 传输 | 改走 `WSS /v1/ws/room` 通道 |
| 元数据加密 | `libUnityPlugin.so` 运行时 RC4 解密 | 该 ARM so 不适用于 WASM | 源码工程内移除自定义加密钩子（授权后无需保留） |

**合规性说明**：授权范围为游戏全部文件，故移除自定义加密钩子、改写署名与品牌均在授权内。但 **12 个第三方许可 TextAsset（Kenney / Rotorz / Photon / eurof_tt 字体）须保留**——那是第三方素材许可条款，不属于原作者可让渡的署名权。

---

## 三、网页侧交付物

| 文件 | 作用 |
|---|---|
| `index.html` + `site/*` | HTML 交付工作台：总览、解析报告、改造规范、痕迹与多云印记、资源清单检索、接口调试台、WebGL 方案、交付索引 |
| `webgl/index.html` | Unity WebGL 承载页：加载进度、错误降级、全屏、后端配置注入 |
| `webgl/TemplateData/style.css` | 承载页样式，兼容 Unity 2019.4 默认 WebGL Template |
| `unity/Plugins/WebGL/BackendWebSocket.jslib` | `WS_Connect` / `WS_Send` / `WS_Close` / `WS_State` / `WS_IsSecurePage` / `WS_SetEventTarget` / `WS_SetSecureMode`（默认拒绝 `ws://`） |
| `unity/BackendGatewayWebGL.cs` | WebGL 平台网关：REST(UnityWebRequest) + WS(jslib) + 资源清单 + 心跳 |
| `unity/BackendBootstrapWebGL.cs` | 网页版唯一挂载点，桥接既有 `ChatGui` / `NetManager` 事件 |
| `backend/server.py` | 增加 `CORSMiddleware`（OPTIONS 预检）、`/portal/` 静态托管 |

### jslib 桥接原理

```js
mergeInto(LibraryManager.library, {
  WS_Connect: function (urlPtr, targetPtr) { /* new WebSocket(...) */ },
  WS_Send:    function (textPtr) { /* ws.send(...) */ },
  WS_Close:   function () { /* ws.close() */ }
});
```

浏览器原生 WebSocket 由 JS 持有，`onopen/onmessage/onclose/onerror` 统一转成 JSON 事件，通过 `window.unityInstance.SendMessage("BackendGatewayWebGL", "OnWsEvent", json)` 回传 Unity 主线程；C# 侧 `[DllImport("__Internal")]` 声明，不再引用 `System.Threading` 与 `ClientWebSocket`，因此可在 WebGL/IL2CPP 下正常编译运行。**联机架构统一 WSS**：`WS_CTX.requireSecure` 默认为 1，`WS_Connect` 遇到 `ws://` 直接回传 `WSS_REQUIRED` 错误而不建连；C# 侧 `BackendConfig.requireSecureTransport` 与 `BackendGatewayWebGL.ConfigureFromWeb` 会再把 `ws://`/`http://` 升级为 `wss://`/`https://`。仅本机调试可调用 `WS_SetSecureMode(0)` 并置 `allowInsecureLocalDev=true`。

### 平台条件编译

```
UNITY_WEBGL && !UNITY_EDITOR  → BackendGatewayWebGL + BackendBootstrapWebGL + jslib
其它平台                      → BackendGateway + BackendBootstrap（桌面/Android 原适配层）
```

两套适配层共享 `BackendConfig`、`SimpleJson`、`IBackendServices` 与后端契约，业务代码无需分叉。

---

## 四、五项需求在网页形态下的对应

| # | 需求 | 网页形态落地 |
|---|---|---|
| 1 | 改大部分美术资源 | A–E 组同 `path_id` 原位替换，构建进 `*.data.unityweb`；F 组（photon 572 条、引擎内置、字体、许可）锁定。亦可由 `GET /v1/assets/manifest` 运行时下发覆盖 |
| 2 | 清原创作者痕迹 | 授权后改写署名文本、作者形象 NPC/图集、制作组专属内容、品牌 LOGO 与签名主体；纯技术残留直接清理；第三方许可保留 |
| 3 | 多云 / 特殊印记 | 候选 A（Photon 多云区域）落到 `/v1/regions` + `BackendGatewayWebGL` 区域选择；候选 E（品牌印记）落到 A 组品牌替换；候选 C/D 仅换美术表现，玩法机制原样 |
| 4 | 重写改动处、主体与未改资源原样 | 新增独立适配层 + jslib，不打 `libil2cpp.so` 补丁；`tools/verify_unchanged.py` 做 9 项 diff 校验 |
| 5 | 后端接口 | 聊天室 `WSS /v1/ws/chat`、联机 `WSS /v1/ws/room`、资源下发 `/v1/assets/*`，地址全部配置注入，支持后续换服务器与多区域 |

---

## 五、构建执行步骤（源码工程或反推骨架到位后）

1. **导入适配层**：`unity/*.cs` 拷入 `Assets/`，`BackendWebSocket.jslib` 放入 `Assets/Plugins/WebGL/`。
2. **资源替换**：按 `tools/patch_manifest.json` 的 A–E 组，同 `path_id` 覆盖像素数据，保持尺寸/格式/pivot/border/图集不变。
3. **去痕迹 / 换品牌**：改写署名与 LOGO 为工作室内容，保留 12 个第三方许可 TextAsset。
4. **切换构建目标**：`Build Settings → WebGL`；关闭原 `libUnityPlugin.so` 的自定义元数据加密钩子；`Player Settings` 中 `companyName`/`productName` 改为工作室。
5. **导出与部署**：以 `webgl/index.html` 作为 WebGL Template（把四个 Build 路径替换为 `{{{ LOADER_FILENAME }}}` 等模板变量），导出后托管静态资源；后端配置 `window.BACKEND_CONFIG`，启用 HTTPS/WSS 与 CORS。
6. **回归**：重新导出清单跑 `verify_unchanged.py`，确认对象数 32,505、`path_id` 集合、场景列表、资源路径表与非替换项哈希一致。

---

## 六、当前工程性缺口（与授权无关）

资料库中交付的是 **APK 编译产物**，不含 Unity 源码工程（`Assets/`、`ProjectSettings/`、`*.unity` 源文件）。`Build/*.wasm.unityweb` 必须由 Unity Editor 从源码工程导出，**无法由 APK 逆向生成可运行的网页游戏**。

**2026-12-12 进展：原作者已失联，改走反推构建**。资料库新上传的 `0.40A3电脑版.zip` 同样是编译产物（Unity 2019.4.18f1c1 Windows IL2CPP 独立版），不含源码工程，因此等待原作者已无意义。本轮已从两份编译产物反推出**可由 Unity Editor 打开的工程骨架 `reconstructed/`**：294 个可导入资源实体、1,368 份 typetree 结构描述、1,714 条路径映射、4 场景与 Tag/Layer 配置、包依赖推断、以及 11 个可编译 C# 签名桩（303 类 / 1,824 方法）。依据电脑版**明文标准 IL2CPP v24 `global-metadata.dat`** 解出 38,664 个标识符、5,114 个类型定义、32,193 个方法签名。详见《反推构建报告.md》。

**剩余缺口**：IL2CPP AOT 机器码不可逆，签名桩不含实现，故 `Build/*.wasm.unityweb` 仍需按签名与结构描述**重写玩法逻辑**后由 Unity Editor 导出 —— 这一步不需要原作者，但属于重制。按《反推构建报告.md》§5 六步执行即可；HTML 承载页、jslib、WSS 联机架构、CORS、后端原型、改造规范与校验工具均已备齐。

---

## 七、部署拓扑建议

```
[用户浏览器]
   ├── 静态资源（CDN / Nginx）：index.html + TemplateData/ + Build/*.unityweb
   ├── REST  https://api.<domain>/v1/*        （CORS 白名单：网页域名）
   ├── WSS   wss://api.<domain>/v1/ws/chat    （聊天室）
   ├── WSS   wss://api.<domain>/v1/ws/room    （联机状态转发）
   └── 资源  https://cdn.<domain>/assets/*    （manifest 下发的 path_id 覆盖资源）
```

`backend/server.py` 为内存态原型，生产环境请替换为正式鉴权、Redis 发布订阅、对象存储 + CDN 与 HTTPS/WSS。

---

## 八、WSS 联机配置（架构层）

联机架构统一为 **WSS**，即 `wss://<host>/v1/ws/chat` 与 `wss://<host>/v1/ws/room`，REST 同步为 `https://`。以下四处共同保证不会退回明文：

| 层 | 机制 |
|---|---|
| 后端契约 | `GET /v1/config` 的 `transport.wsBaseUrl`、`GET /v1/regions` 的 `wsUrl` 只下发 `wss://`；`x-websocket._transport.scheme: wss` |
| 客户端配置 | `BackendConfig.requireSecureTransport=true`，`Http()`/`Ws()` 自动把 `http://`→`https://`、`ws://`→`wss://`；`allowInsecureLocalDev` 发布必须为 `false` |
| WebGL 网关 | `ConfigureFromWeb` 升级协议并调用 `WS_SetSecureMode(1)`；`/v1/regions` 下发的 `wsUrl` 再升级一次 |
| jslib | `WS_CTX.requireSecure=1`，`WS_Connect` 遇 `ws://` 回传 `WSS_REQUIRED` 错误且不建连；HTTPS 页面额外校验 `wss://` 前缀 |

### 后端环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PUBLIC_HOST` | `127.0.0.1:8000` | 对外下发的主机名/端口，生产改为工作室域名 |
| `WS_SCHEME` | `wss` | 联机协议，仅本机调试可设 `ws` |
| `HTTP_SCHEME` | `https` | REST 协议，仅本机调试可设 `http` |
| `REQUIRE_SECURE` | `1` | `/v1/config` 的 `requireSecure` 标志；设 `0` 表示明文调试 |
| `SSL_KEYFILE` / `SSL_CERTFILE` | 空 | 由 uvicorn 直接终止 TLS，同端口提供 https 与 wss |
| `PORT` | `8000` | 监听端口 |

### 本地跑真 WSS

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -keyout /tmp/dev.key -out /tmp/dev.crt -subj '/CN=127.0.0.1'
SSL_KEYFILE=/tmp/dev.key SSL_CERTFILE=/tmp/dev.crt python3 backend/server.py
curl -sk https://127.0.0.1:8000/v1/regions   # wsUrl 应为 wss://...
# 浏览器需先信任自签证书，否则 wss:// 握手会被拒绝
```

### 生产 Nginx 终止 TLS（推荐）

```nginx
server {
    listen 443 ssl http2;
    server_name api.<domain>;
    ssl_certificate     /etc/ssl/<domain>.crt;
    ssl_certificate_key /etc/ssl/<domain>.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    location /v1/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;      # WSS 升级关键
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;                    # 长连接不提前断开
    }
}
```

后端进程不启用 `SSL_*`，由 Nginx 终止 TLS 并转发；`PUBLIC_HOST` 设为 `api.<domain>`，使 `/v1/config` 与 `/v1/regions` 下发正确的 `wss://api.<domain>/v1/ws`。

---

## 附：原作素材移植与「点开即玩」成品（最终形态）

按应用包与电脑版里的东西来做：从 `resources.assets` / `sharedassets*` 导出真实原作精灵，
玩法与移动方式保持原样、素材先不变，仅剔除原作者痕迹（LOGO、开局 CG 小人、渠道与人名），
整合为单文件成品 **`怪物狂潮.html`**。

- 成品：`怪物狂潮.html`（2.27 MB，331 个原作精灵内嵌，零外部依赖，`file://` 双击即玩）
- 素材：`original_assets/`（2,370 精灵 + 437 贴图，34.8 MB 原样导出）
- 清单：`原作素材内嵌映射.csv`、`original_assets/原作素材清单.csv`、`original_assets/原作者痕迹剔除清单.csv`
- 说明：`原作素材移植说明.md`；工作台第 11 页「原作素材移植」
- 源码：`game_src/`；构建：`python3 tools/export_original.py` + `python3 tools/build_original_html.py`
- 服务端接口已提前留好：`game_src/net.js` 暴露 `GWKC_NET`，15 个端点（REST 13 + WSS 2）与
  `backend/server.py` 的 `/v1/*` 对齐，默认离线降级、配置即接入、强制 WSS；
  玩法同步钩子 `syncPlayer / syncWorld / syncEnemy / syncBuild / syncBullet` 已就位。
- 技术权衡：IL2CPP AOT 机器码不可逆且 Unity WebGL 需 `Build/*.wasm.unityweb` 经 HTTP(S) 加载，
  单文件成品因此采用 HTML5 重建版；`reconstructed/` 的 Unity 2019.4.18f1c1 反推工程、
  `webgl/` 承载页与 `unity/Plugins/WebGL/` 适配层原样保留，作为后续继续开发的引擎基线。
