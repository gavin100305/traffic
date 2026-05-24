"""WebSocket endpoint and connection manager for real-time updates."""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.logging_config import get_logger
from app.models.intersection import AddVehiclesRequest, EmergencyRequest


logger = get_logger(__name__)
router = APIRouter()


class ConnectionManager:
    """Track active WebSocket clients and broadcast simulation snapshots."""

    def __init__(self) -> None:
        """Initialize an empty active connection list."""
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        """Accept and register a new WebSocket connection."""
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        """Remove a disconnected WebSocket from the active connection list."""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict) -> None:
        """Broadcast a JSON message to all connected clients."""
        disconnected: list[WebSocket] = []
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        for connection in disconnected:
            self.disconnect(connection)

    async def send_personal(self, message: dict, websocket: WebSocket) -> None:
        """Send a JSON message to one specific client."""
        await websocket.send_json(message)

    def get_connection_count(self) -> int:
        """Return the current number of connected clients."""
        return len(self.active_connections)


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    """Handle WebSocket connections for real-time simulation updates and controls."""
    await manager.connect(websocket)
    try:
        simulation_service = websocket.app.state.simulation_service
        await manager.send_personal(websocket.app.state.intersection_state.to_snapshot().model_dump(), websocket)
        while True:
            payload = await websocket.receive_json()
            message_type = payload.get("type")

            if message_type == "ping":
                await manager.send_personal({"type": "pong"}, websocket)
                continue

            if message_type == "add_vehicles":
                request = AddVehiclesRequest.model_validate(payload)
                await simulation_service.add_vehicles(request.direction, request.count)
                await manager.send_personal(
                    websocket.app.state.intersection_state.to_snapshot().model_dump(),
                    websocket,
                )
                continue

            if message_type == "emergency":
                request = EmergencyRequest.model_validate(payload)
                await simulation_service.trigger_emergency(request.direction)
                await manager.send_personal(
                    websocket.app.state.intersection_state.to_snapshot().model_dump(),
                    websocket,
                )
                continue

            await manager.send_personal({"type": "error", "message": "Unsupported message type."}, websocket)
    except WebSocketDisconnect:
        logger.debug("WebSocket client disconnected.")
    except Exception:
        logger.exception("WebSocket endpoint error.")
        await manager.send_personal({"type": "error", "message": "WebSocket processing failed."}, websocket)
    finally:
        manager.disconnect(websocket)
