"""Intersection state inspection API routes."""

from fastapi import APIRouter, Depends, HTTPException

from app.api import get_state
from app.core.logging_config import get_logger
from app.engine.heuristic import PHASE_DEFINITIONS
from app.engine.state import IntersectionState
from app.models.intersection import IntersectionStateSnapshot


logger = get_logger(__name__)
router = APIRouter(tags=["intersection"])


@router.get("/state", response_model=IntersectionStateSnapshot)
async def get_intersection_state(
    state: IntersectionState = Depends(get_state),
) -> IntersectionStateSnapshot:
    """Return the full current intersection snapshot."""
    try:
        return state.to_snapshot()
    except Exception as exc:
        logger.exception("Failed to fetch intersection state.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/lanes")
async def get_lane_states(
    state: IntersectionState = Depends(get_state),
) -> dict[str, dict]:
    """Return the per-lane state dictionary."""
    try:
        snapshot = state.to_snapshot()
        return {key: lane.model_dump() for key, lane in snapshot.lanes.items()}
    except Exception as exc:
        logger.exception("Failed to fetch lane states.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/phases")
async def get_phases() -> list[dict]:
    """Return the static list of phase definitions."""
    try:
        return [definition.model_dump() for definition in PHASE_DEFINITIONS.values()]
    except Exception as exc:
        logger.exception("Failed to fetch phase definitions.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/queues")
async def get_queues(
    state: IntersectionState = Depends(get_state),
) -> dict[str, int]:
    """Return only the current queue lengths."""
    try:
        return state.queues.copy()
    except Exception as exc:
        logger.exception("Failed to fetch queue lengths.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
