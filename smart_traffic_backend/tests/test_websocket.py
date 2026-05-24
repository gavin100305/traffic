"""WebSocket integration tests."""

from fastapi.testclient import TestClient

from main import app


def test_websocket_connects_and_replies_to_ping() -> None:
    """WebSocket clients should receive an initial snapshot and respond to ping."""
    with TestClient(app) as client:
        with client.websocket_connect("/ws") as websocket:
            initial_message = websocket.receive_json()
            assert "current_phase_name" in initial_message

            websocket.send_json({"type": "ping"})
            pong = websocket.receive_json()
            assert pong == {"type": "pong"}


def test_websocket_adds_vehicles_and_sets_emergency() -> None:
    """WebSocket control messages should mutate shared state and send updated snapshots."""
    with TestClient(app) as client:
        with client.websocket_connect("/ws") as websocket:
            websocket.receive_json()

            websocket.send_json({"type": "add_vehicles", "direction": "N", "count": 2})
            updated_snapshot = websocket.receive_json()
            assert updated_snapshot["lanes"]["N"]["queue_length"] == 2

            websocket.send_json({"type": "emergency", "direction": "E"})
            emergency_snapshot = websocket.receive_json()
            assert emergency_snapshot["emergency_direction"] == "E"
