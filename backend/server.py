"""
0.40A3 客户端后端接口原型（S2：接口预留）

能力：
  - REST：鉴权/配置/区域发现、房间与匹配、资源清单与下发、上报
  - WebSocket：/v1/ws/chat 聊天室、/v1/ws/room 联机状态转发

运行：
  python backend/server.py            # 默认 0.0.0.0:8000
  uvicorn backend.server:app --reload # 等价方式

说明：内存态原型，用于接口联调与契约验证。生产环境请替换为
      正式鉴权、Redis 发布订阅、对象存储 + CDN、HTTPS/WSS。
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import os
import secrets
import time
from collections import defaultdict, deque
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="0.40A3 Backend Gateway", version="1.0.0")

# Unity WebGL 网页形态：页面由独立静态域名托管，REST 调用必须允许跨域。
# CORSMiddleware 会处理 OPTIONS 预检与 Access-Control-Allow-* 响应头。
# WebSocket 不走 CORS，由浏览器原生握手 + jslib 桥接处理。
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # 生产环境改为工作室网页域名白名单
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

CLIENT_VERSION = os.getenv("CLIENT_VERSION", "0.40A3")
MANIFEST_VERSION = os.getenv("MANIFEST_VERSION", "2026.12.12-1")
ASSET_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")

# ---------------------------------------------------------------- 传输安全（WSS）
# 联机架构统一为 WSS：/v1/config 与 /v1/regions 只下发 wss:// 地址。
# 生产：PUBLIC_HOST 改为工作室域名，TLS 由 Nginx/负载均衡终止，或启用 SSL_KEYFILE/SSL_CERTFILE。
# 本地联调：openssl 生成自签证书后用 SSL_KEYFILE/SSL_CERTFILE 启动，即可跑真 WSS。
# 仅调试时可显式 REQUIRE_SECURE=0 WS_SCHEME=ws HTTP_SCHEME=http 退回明文。
PUBLIC_HOST = os.getenv("PUBLIC_HOST", "127.0.0.1:8000")
WS_SCHEME = os.getenv("WS_SCHEME", "wss")
HTTP_SCHEME = os.getenv("HTTP_SCHEME", "https")
REQUIRE_SECURE = os.getenv("REQUIRE_SECURE", "1") == "1"
WS_BASE = WS_SCHEME + "://" + PUBLIC_HOST + "/v1/ws"

REGIONS = [
    {"id": "cn-east", "name": "华东", "host": PUBLIC_HOST,
     "wsUrl": WS_BASE, "capacity": 200, "load": 0.0},
    {"id": "cn-north", "name": "华北", "host": PUBLIC_HOST,
     "wsUrl": WS_BASE, "capacity": 200, "load": 0.0},
]

# ---------------------------------------------------------------- 内存状态
tokens: Dict[str, Dict[str, Any]] = {}
users: Dict[str, Dict[str, Any]] = {}
rooms: Dict[str, Dict[str, Any]] = {}
chat_history: Dict[str, deque] = defaultdict(lambda: deque(maxlen=200))
chat_clients: Dict[str, set] = defaultdict(set)   # channel -> set[WebSocket]
room_clients: Dict[str, set] = defaultdict(set)   # roomId  -> set[WebSocket]
send_times: Dict[str, deque] = defaultdict(deque)


def now() -> int:
    return int(time.time())


def ok(data: Any = None) -> JSONResponse:
    return JSONResponse({"ok": True, "data": data, "error": None, "ts": now()})


def fail(code: str, message: str, status: int = 400) -> JSONResponse:
    return JSONResponse({"ok": False, "data": None,
                         "error": {"code": code, "message": message}, "ts": now()},
                        status_code=status)


def auth(request: Request) -> Optional[Dict[str, Any]]:
    h = request.headers.get("Authorization", "")
    if not h.startswith("Bearer "):
        return None
    t = tokens.get(h[7:])
    if not t or t["expiresAt"] < now():
        return None
    return users.get(t["userId"])


def auth_ws(token: str) -> Optional[Dict[str, Any]]:
    t = tokens.get(token)
    if not t or t["expiresAt"] < now():
        return None
    return users.get(t["userId"])


def rate_ok(key: str, limit: int, window: float = 1.0) -> bool:
    q = send_times[key]
    t = time.time()
    while q and t - q[0] > window:
        q.popleft()
    if len(q) >= limit:
        return False
    q.append(t)
    return True


def public_room(r: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in r.items() if k != "password"}


async def broadcast(channel: str, payload: Dict[str, Any], exclude: WebSocket | None = None) -> None:
    dead = []
    for ws in list(chat_clients.get(channel, ())):
        if ws is exclude:
            continue
        try:
            await ws.send_json(payload)
        except Exception:
            dead.append(ws)
    for ws in dead:
        chat_clients[channel].discard(ws)


async def room_broadcast(room_id: str, payload: Dict[str, Any], exclude: WebSocket | None = None) -> None:
    dead = []
    for ws in list(room_clients.get(room_id, ())):
        if ws is exclude:
            continue
        try:
            await ws.send_json(payload)
        except Exception:
            dead.append(ws)
    for ws in dead:
        room_clients[room_id].discard(ws)


# ---------------------------------------------------------------- 通用
@app.get("/v1/health")
async def health():
    return ok({"status": "up", "version": CLIENT_VERSION,
               "transport": HTTP_SCHEME + "+" + WS_SCHEME,
               "requireSecure": REQUIRE_SECURE, "ts": now()})


@app.post("/v1/auth/guest")
async def guest(request: Request):
    body = await request.json()
    device_id = str(body.get("deviceId") or secrets.token_hex(8))
    nickname = str(body.get("nickname") or "玩家" + secrets.token_hex(2))[:24]
    uid = "u_" + hashlib.sha256(device_id.encode()).hexdigest()[:12]
    users[uid] = {"userId": uid, "nickname": nickname, "createdAt": now()}
    token = secrets.token_urlsafe(24)
    tokens[token] = {"userId": uid, "expiresAt": now() + 86400}
    return ok({"token": token, "userId": uid, "nickname": nickname, "expiresIn": 86400})


@app.get("/v1/config")
async def config():
    return ok({
        "minClientVersion": CLIENT_VERSION,
        "assetManifestUrl": "/v1/assets/manifest",
        "regions": REGIONS,
        "chatChannels": ["world", "room", "team"],
        "transport": {
            "http": HTTP_SCHEME, "ws": WS_SCHEME,
            "wsBaseUrl": WS_BASE, "requireSecure": REQUIRE_SECURE,
            "chatUrl": WS_BASE + "/chat", "roomUrl": WS_BASE + "/room",
        },
        "features": {"chat": True, "multiplayer": True, "remoteAssets": True},
    })


@app.get("/v1/regions")
async def regions():
    return ok(REGIONS)


# ---------------------------------------------------------------- 房间 / 匹配
@app.get("/v1/rooms")
async def list_rooms(request: Request):
    private = request.query_params.get("private")
    region = request.query_params.get("region")
    items = []
    for r in rooms.values():
        if private is not None and str(r["isPrivate"]).lower() != private.lower():
            continue
        if region and r["region"] != region:
            continue
        items.append(public_room(r))
    return ok({"items": items, "total": len(items)})


@app.post("/v1/rooms")
async def create_room(request: Request):
    user = auth(request)
    if not user:
        return fail("UNAUTHORIZED", "需要 token", 401)
    b = await request.json()
    name = str(b.get("name") or "新房间")[:32]
    max_players = min(max(int(b.get("maxPlayers") or 8), 2), 32)
    rid = "r_" + secrets.token_hex(4)
    rooms[rid] = {
        "id": rid, "name": name,
        "region": str(b.get("region") or "cn-east"),
        "hostId": user["userId"],
        "members": [{"userId": user["userId"], "nickname": user["nickname"]}],
        "maxPlayers": max_players,
        "isPrivate": bool(b.get("isPrivate")),
        "password": b.get("password"),
        "worldSeed": b.get("worldSeed") or secrets.randbelow(2 ** 31),
        "saveId": b.get("saveId"),
        "version": CLIENT_VERSION,
        "createdAt": now(),
    }
    return ok(public_room(rooms[rid]))


@app.get("/v1/rooms/{rid}")
async def get_room(rid: str):
    r = rooms.get(rid)
    return ok(public_room(r)) if r else fail("ROOM_NOT_FOUND", "房间不存在", 404)


@app.post("/v1/rooms/{rid}/join")
async def join_room(rid: str, request: Request):
    user = auth(request)
    if not user:
        return fail("UNAUTHORIZED", "需要 token", 401)
    r = rooms.get(rid)
    if not r:
        return fail("ROOM_NOT_FOUND", "房间不存在", 404)
    if len(r["members"]) >= r["maxPlayers"]:
        return fail("ROOM_FULL", "连接失败！服务器满人！", 409)
    b = await request.json()
    if r["isPrivate"] and r.get("password") and b.get("password") != r["password"]:
        return fail("UNAUTHORIZED", "房间密码错误", 403)
    if user["userId"] not in [m["userId"] for m in r["members"]]:
        r["members"].append({"userId": user["userId"], "nickname": user["nickname"]})
    await room_broadcast(rid, {"type": "join", "userId": user["userId"],
                               "nickname": user["nickname"], "ts": now()})
    return ok({"roomId": rid, "userId": user["userId"], "hostId": r["hostId"],
               "members": r["members"], "worldSeed": r["worldSeed"],
               "wsUrl": "/v1/ws/room", "snapshotUrl": f"/v1/rooms/{rid}"})


@app.delete("/v1/rooms/{rid}/leave")
async def leave_room(rid: str, request: Request):
    user = auth(request)
    if not user:
        return fail("UNAUTHORIZED", "需要 token", 401)
    r = rooms.get(rid)
    if not r:
        return fail("ROOM_NOT_FOUND", "房间不存在", 404)
    r["members"] = [m for m in r["members"] if m["userId"] != user["userId"]]
    if r["hostId"] == user["userId"] and r["members"]:
        r["hostId"] = r["members"][0]["userId"]
        await room_broadcast(rid, {"type": "host", "hostId": r["hostId"], "ts": now()})
    await room_broadcast(rid, {"type": "leave", "userId": user["userId"], "ts": now()})
    if not r["members"]:
        rooms.pop(rid, None)
    return ok({"left": True})


@app.post("/v1/matchmaking/random")
async def random_match(request: Request):
    user = auth(request)
    if not user:
        return fail("UNAUTHORIZED", "需要 token", 401)
    candidates = [r for r in rooms.values()
                  if not r["isPrivate"] and len(r["members"]) < r["maxPlayers"]]
    if candidates:
        r = min(candidates, key=lambda x: len(x["members"]))
        r["members"].append({"userId": user["userId"], "nickname": user["nickname"]})
        return ok({"roomId": r["id"], "hostId": r["hostId"], "matched": True})
    return ok({"matched": False, "suggestion": "POST /v1/rooms"})


# ---------------------------------------------------------------- 资源下发
@app.get("/v1/assets/manifest")
async def asset_manifest(request: Request):
    """
    清单文件：backend/assets/manifest.json
    条目用 pathId 对齐 inventory/美术资源清单.csv，客户端按 path_id 覆盖运行时资源。
    """
    path = os.path.join(ASSET_ROOT, "manifest.json")
    entries: List[Dict[str, Any]] = []
    if os.path.isfile(path):
        with open(path, "r", encoding="utf-8") as f:
            cfg = json.load(f)
        entries = cfg.get("entries", [])
    cv = request.query_params.get("clientVersion", CLIENT_VERSION)
    return ok({
        "manifestVersion": MANIFEST_VERSION,
        "clientVersion": cv,
        "entries": [dict(e, url=f"/v1/assets/{e['id']}") for e in entries],
        "fallback": "bundled",
    })


@app.get("/v1/assets/{asset_id}")
async def get_asset(asset_id: str):
    path = os.path.join(ASSET_ROOT, "manifest.json")
    entry = None
    if os.path.isfile(path):
        with open(path, "r", encoding="utf-8") as f:
            entry = next((e for e in json.load(f).get("entries", []) if e["id"] == asset_id), None)
    if not entry or not entry.get("file"):
        return fail("ASSET_NOT_FOUND", "资源不存在或未配置文件", 404)
    fp = os.path.join(ASSET_ROOT, entry["file"])
    if not os.path.isfile(fp):
        return fail("ASSET_NOT_FOUND", "资源文件缺失", 404)
    data = open(fp, "rb").read()
    etag = hashlib.sha256(data).hexdigest()[:16]
    return Response(content=data, media_type=entry.get("mime", "application/octet-stream"),
                    headers={"ETag": etag, "Cache-Control": "public, max-age=300"})


@app.post("/v1/assets/report")
async def asset_report(request: Request):
    b = await request.json()
    # 生产环境写日志/指标；原型仅回执
    return ok({"received": True, "assetId": b.get("assetId"),
               "success": bool(b.get("success", True)), "ts": now()})


# ---------------------------------------------------------------- WebSocket: 聊天室
@app.websocket("/v1/ws/chat")
async def ws_chat(ws: WebSocket):
    token = ws.query_params.get("token", "")
    user = auth_ws(token)
    if not user:
        await ws.close(code=4401)
        return
    await ws.accept()
    channel = ws.query_params.get("channel", "world")
    chat_clients[channel].add(ws)
    await ws.send_json({"type": "welcome", "userId": user["userId"],
                        "channels": [channel], "serverTime": now(), "ts": now()})
    await ws.send_json({"type": "presence", "channel": channel,
                        "online": len(chat_clients[channel]), "ts": now()})
    try:
        while True:
            msg = await ws.receive_json()
            t = msg.get("type")
            if t == "ping":
                await ws.send_json({"type": "pong", "ts": msg.get("ts"), "serverTime": now()})
            elif t == "subscribe":
                ch = str(msg.get("channel") or channel)[:64]
                chat_clients[channel].discard(ws)
                chat_clients[ch].add(ws)
                channel = ch
                await ws.send_json({"type": "ack", "action": "subscribe", "channel": ch, "ts": now()})
            elif t == "unsubscribe":
                chat_clients[channel].discard(ws)
                await ws.send_json({"type": "ack", "action": "unsubscribe", "channel": channel, "ts": now()})
            elif t == "message":
                if not rate_ok("chat:" + user["userId"], 5):
                    await ws.send_json({"type": "error", "code": "RATE_LIMITED", "message": "发送过快"})
                    continue
                text = str(msg.get("text") or "")[:500]
                ch = str(msg.get("channel") or channel)[:64]
                item = {"type": "message", "id": secrets.token_hex(6),
                        "channel": ch, "from": user["userId"],
                        "nickname": user["nickname"], "text": text, "ts": now()}
                chat_history[ch].append(item)
                await ws.send_json({"type": "ack", "clientMsgId": msg.get("clientMsgId"),
                                    "id": item["id"], "ts": now()})
                await broadcast(ch, item)
            elif t == "history":
                ch = str(msg.get("channel") or channel)[:64]
                limit = min(int(msg.get("limit") or 20), 100)
                await ws.send_json({"type": "history", "channel": ch,
                                    "items": list(chat_history[ch])[-limit:], "ts": now()})
            else:
                await ws.send_json({"type": "error", "code": "INVALID_ARGUMENT",
                                    "message": f"未知消息类型 {t}"})
    except (WebSocketDisconnect, Exception):
        pass
    finally:
        chat_clients[channel].discard(ws)
        await broadcast(channel, {"type": "presence", "channel": channel,
                                  "online": len(chat_clients[channel]), "ts": now()})


# ---------------------------------------------------------------- WebSocket: 联机
@app.websocket("/v1/ws/room")
async def ws_room(ws: WebSocket):
    token = ws.query_params.get("token", "")
    user = auth_ws(token)
    rid = ws.query_params.get("room", "")
    if not user or rid not in rooms:
        await ws.close(code=4401)
        return
    await ws.accept()
    room_clients[rid].add(ws)
    r = rooms[rid]
    await ws.send_json({"type": "welcome", "roomId": rid, "userId": user["userId"],
                        "hostId": r["hostId"], "members": r["members"],
                        "worldSeed": r["worldSeed"], "serverTime": now(), "ts": now()})
    try:
        while True:
            msg = await ws.receive_json()
            t = msg.get("type")
            if t == "ping":
                await ws.send_json({"type": "pong", "ts": msg.get("ts"), "serverTime": now()})
            elif t in ("state", "event", "snapshot"):
                if not rate_ok("room:" + user["userId"], 30):
                    continue
                out = dict(msg)
                out["from"] = user["userId"]
                out["ts"] = now()
                await room_broadcast(rid, out, exclude=ws)
            else:
                await ws.send_json({"type": "error", "code": "INVALID_ARGUMENT",
                                    "message": f"未知消息类型 {t}"})
    except (WebSocketDisconnect, Exception):
        pass
    finally:
        room_clients[rid].discard(ws)
        await room_broadcast(rid, {"type": "leave", "userId": user["userId"], "ts": now()})


# ---------------------------------------------------------------- 静态网页托管
# 便于本地联调：/portal/ 打开 HTML 交付工作台，/portal/webgl/ 打开 WebGL 承载页。
# 生产环境请用 Nginx / CDN 单独托管静态资源，不要由 API 进程暴露工作目录。
WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if os.path.isdir(os.path.join(WORKSPACE, "site")):
    app.mount("/portal", StaticFiles(directory=WORKSPACE, html=True), name="portal")


if __name__ == "__main__":
    import uvicorn
    # WSS 直连模式：SSL_KEYFILE / SSL_CERTFILE 指向证书时由 uvicorn 终止 TLS，
    # 同一端口同时提供 https:// 与 wss://。生产更推荐 Nginx 反代终止 TLS。
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")),
                ssl_keyfile=os.getenv("SSL_KEYFILE") or None,
                ssl_certfile=os.getenv("SSL_CERTFILE") or None)
