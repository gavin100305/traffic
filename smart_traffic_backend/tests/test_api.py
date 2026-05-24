"""Integration tests for the FastAPI HTTP API."""

import pytest


@pytest.mark.asyncio
async def test_health_endpoint_returns_200(async_client) -> None:
    """Health endpoint should respond successfully."""
    response = await async_client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_start_simulation_returns_running_status(async_client) -> None:
    """Starting the simulation should return a running snapshot."""
    response = await async_client.post(
        "/simulation/start",
        json={"mode": "normal", "algorithm": "greedy"},
    )
    payload = response.json()
    assert response.status_code == 200
    assert payload["success"] is True
    assert payload["data"]["status"] == "running"


@pytest.mark.asyncio
async def test_cannot_start_already_running_simulation(async_client) -> None:
    """Starting an already-running simulation should return 409."""
    await async_client.post("/simulation/start", json={"mode": "normal", "algorithm": "greedy"})
    response = await async_client.post(
        "/simulation/start",
        json={"mode": "normal", "algorithm": "astar"},
    )
    assert response.status_code == 409
    assert response.json()["success"] is False


@pytest.mark.asyncio
async def test_stop_simulation_returns_stats(async_client) -> None:
    """Stopping the simulation should return the stats payload."""
    await async_client.post("/simulation/start", json={"mode": "normal", "algorithm": "greedy"})
    response = await async_client.post("/simulation/stop")
    payload = response.json()
    assert response.status_code == 200
    assert payload["success"] is True
    assert "total_ticks" in payload["data"]


@pytest.mark.asyncio
async def test_add_vehicles_increases_queue(async_client) -> None:
    """Manual vehicle control should increase the target lane queue."""
    response = await async_client.post("/control/vehicles", json={"direction": "N", "count": 3})
    payload = response.json()
    assert response.status_code == 200
    assert payload["data"]["queue_length"] == 3


@pytest.mark.asyncio
async def test_add_vehicles_validates_max_count(async_client) -> None:
    """Vehicle counts above the request schema max should be rejected."""
    response = await async_client.post("/control/vehicles", json={"direction": "N", "count": 11})
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_emergency_sets_flag(async_client) -> None:
    """Emergency control should persist the emergency direction."""
    response = await async_client.post("/control/emergency", json={"direction": "E"})
    payload = response.json()
    assert response.status_code == 200
    assert payload["data"]["emergency_direction"] == "E"


@pytest.mark.asyncio
async def test_clear_emergency_removes_flag(async_client) -> None:
    """Clearing emergency control should remove the flag."""
    await async_client.post("/control/emergency", json={"direction": "W"})
    response = await async_client.delete("/control/emergency")
    payload = response.json()
    assert response.status_code == 200
    assert payload["data"]["emergency_direction"] is None


@pytest.mark.asyncio
async def test_get_state_returns_snapshot(async_client) -> None:
    """Intersection state endpoint should return a snapshot payload."""
    response = await async_client.get("/intersection/state")
    payload = response.json()
    assert response.status_code == 200
    assert payload["current_phase_name"]
    assert "lanes" in payload


@pytest.mark.asyncio
async def test_analytics_comparison_returns_both_metrics(async_client) -> None:
    """Comparison analytics should expose AI and fixed-timer metrics."""
    response = await async_client.get("/analytics/comparison")
    payload = response.json()
    assert response.status_code == 200
    assert "ai_vehicles_cleared" in payload
    assert "fixed_timer_vehicles_cleared" in payload


@pytest.mark.asyncio
async def test_phase_override_changes_phase(async_client) -> None:
    """Manual phase override should update the current phase immediately."""
    response = await async_client.post(
        "/control/phase-override",
        json={"phase_id": 1, "reason": "Manual demo override"},
    )
    payload = response.json()
    assert response.status_code == 200
    assert payload["data"]["current_phase"] == 1
