# 后端接口原型

为 0.40A3 客户端预留的聊天室 / 联机 / 服务器资源下发接口实现（S2 阶段）。

## 运行

```bash
cd /workspace
python backend/server.py                 # 本地调试入口 http://127.0.0.1:8000
# 或： uvicorn backend.server:app --reload

# WSS 联机（同一端口提供 https:// 与 wss://，自签证书需先信任）
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -keyout /tmp/dev.key -out /tmp/dev.crt -subj '/CN=127.0.0.1'
SSL_KEYFILE=/tmp/dev.key SSL_CERTFILE=/tmp/dev.crt python backend/server.py
```

**联机架构统一 WSS**：`/v1/config` 与 `/v1/regions` 只下发 `wss://` 地址。生产设 `PUBLIC_HOST=api.<domain>` 并由 Nginx 终止 TLS（配置见《WebGL网页化方案.md》§8）。仅本机调试可 `REQUIRE_SECURE=0 WS_SCHEME=ws HTTP_SCHEME=http` 退回明文。

接口文档自动生成：`http://127.0.0.1:8000/docs`；契约文件 `api.yaml`。

**网页形态（Unity WebGL）支持**：已启用 `CORSMiddleware`（`allow_origins=["*"]`，含 OPTIONS 预检），网页可跨域调用 REST；WebSocket 由 `unity/Plugins/WebGL/BackendWebSocket.jslib` 桥接浏览器原生实现，不走 CORS。上线时把 `allow_origins` 改为工作室网页域名白名单。

启动后可直接打开：`http://127.0.0.1:8000/portal/`（HTML 交付工作台）、`http://127.0.0.1:8000/portal/webgl/`（Unity WebGL 承载页）。静态托管仅用于本地联调，生产请用 CDN/Nginx 分离。

## 自测示例

```bash
# 1. 健康检查
curl http://127.0.0.1:8000/v1/health

# 2. 匿名登录
TOKEN=$(curl -s -X POST http://127.0.0.1:8000/v1/auth/guest \
  -H 'Content-Type: application/json' -d '{"deviceId":"dev1","nickname":"测试"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["token"])')

# 3. 配置 / 区域 / 资源清单
curl http://127.0.0.1:8000/v1/config
curl http://127.0.0.1:8000/v1/regions
curl 'http://127.0.0.1:8000/v1/assets/manifest?clientVersion=0.40A3'

# 4. 房间与匹配
curl -X POST http://127.0.0.1:8000/v1/rooms -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"name":"生存一局","maxPlayers":8}'
curl http://127.0.0.1:8000/v1/rooms
```

联机用任意 WSS 客户端连 `wss://127.0.0.1:8000/v1/ws/chat?token=<TOKEN>&channel=world`（自签证书需 `-k` 或先信任），
发送 `{"type":"message","channel":"world","text":"你好","clientMsgId":"1"}`；房间通道为 `wss://.../v1/ws/room?token=<TOKEN>&room=<RID>`。

## 目录

| 文件 | 说明 |
|---|---|
| `server.py` | FastAPI + WebSocket 内存态原型 |
| `api.yaml` | OpenAPI 3 契约 |
| `requirements.txt` | 依赖 |
| `assets/manifest.json` | 资源清单（示例为空，未列出即使用包内原资源） |
| `assets/` | 放置自有美术文件，条目 `file` 指向相对路径 |

## 上线替换点

- `tokens` / `users` → 正式账号与鉴权（JWT/OAuth）
- `chat_clients` / `room_clients` / `chat_history` → Redis 发布订阅 + 持久化
- `assets/` → 对象存储 + CDN，清单按 `manifestVersion` 灰度
- TLS 证书 → 正式 CA 证书替换自签证书；WSS 升级头由 Nginx 配置（`Upgrade` / `Connection: upgrade` / `proxy_read_timeout`）
- 房间状态与转发 → 需要防作弊时升级为权威判定（客户端 `IMatchService` 不变）
