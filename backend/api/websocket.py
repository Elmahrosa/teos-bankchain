from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from typing import Dict
from datetime import datetime, timezone

from backend.core.config import settings

router = APIRouter()

class ConnectionManager:
    """Manage WebSocket connections, keyed by the authenticated user."""

    def __init__(self):
        self.active_connections: Dict[WebSocket, str] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[websocket] = user_id

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket, None)

    async def send_to_user(self, user_id: str, message: dict):
        for connection, connected_user in list(self.active_connections.items()):
            if connected_user == user_id:
                try:
                    await connection.send_json(message)
                except Exception:
                    self.disconnect(connection)

manager = ConnectionManager()

@router.websocket("/notifications")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time notifications (JWT required)."""
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=1008, reason="Unauthorized")
        return
    try:
        claims = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        await websocket.close(code=1008, reason="Unauthorized")
        return

    user_id = claims.get("sub")
    if not isinstance(user_id, str) or not user_id:
        await websocket.close(code=1008, reason="Unauthorized")
        return

    await manager.connect(websocket, user_id)

    try:
        while True:
            # Receive messages from client
            data = await websocket.receive_text()

            # Echo back for now (replace with actual logic)
            await websocket.send_json({
                "type": "ack",
                "message": "Message received",
                "timestamp": datetime.now(timezone.utc).isoformat()
            })
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def send_notification(user_id: str, notification: dict):
    """Send a notification only to sockets authenticated as this user."""
    await manager.send_to_user(user_id, {
        "user_id": user_id,
        "notification": notification,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
