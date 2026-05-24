"""Health-check API routes."""

import time

from fastapi import APIRouter, Request

from app.core.config import settings
from app.models.intersection import HealthResponse


router = APIRouter(tags=["health"])


@router.get("", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    """Return service health information and simulation lifecycle state."""
    uptime_seconds = time.monotonic() - request.app.state.started_at
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        uptime_seconds=uptime_seconds,
        simulation_status=request.app.state.intersection_state.status,
    )


@router.get("/ping")
async def ping() -> dict[str, str]:
    """Return a simple ping response."""
    return {"ping": "pong"}
