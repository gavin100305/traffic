"""Analytics reporting API routes."""

from fastapi import APIRouter, Depends, HTTPException

from app.api import get_analytics_service
from app.core.logging_config import get_logger
from app.services.analytics_service import AnalyticsService


logger = get_logger(__name__)
router = APIRouter(tags=["analytics"])


@router.get("/stats")
async def get_stats(
    analytics_service: AnalyticsService = Depends(get_analytics_service),
) -> dict:
    """Return the full simulation statistics payload."""
    try:
        return analytics_service.get_stats().model_dump()
    except Exception as exc:
        logger.exception("Failed to fetch stats.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/comparison")
async def get_comparison(
    analytics_service: AnalyticsService = Depends(get_analytics_service),
) -> dict[str, float | int]:
    """Return AI versus fixed-timer comparison metrics."""
    try:
        return analytics_service.get_comparison()
    except Exception as exc:
        logger.exception("Failed to fetch comparison analytics.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/history")
async def get_history(
    analytics_service: AnalyticsService = Depends(get_analytics_service),
) -> list[dict]:
    """Return the last 50 simulation snapshots."""
    try:
        return [snapshot.model_dump() for snapshot in analytics_service.get_history()]
    except Exception as exc:
        logger.exception("Failed to fetch history.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/phase-distribution")
async def get_phase_distribution(
    analytics_service: AnalyticsService = Depends(get_analytics_service),
) -> dict[str, int]:
    """Return the number of ticks spent in each phase."""
    try:
        return analytics_service.get_phase_distribution()
    except Exception as exc:
        logger.exception("Failed to fetch phase distribution.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/lane-stats")
async def get_lane_stats(
    analytics_service: AnalyticsService = Depends(get_analytics_service),
) -> dict[str, dict[str, float | int]]:
    """Return per-lane arrival, clearance, wait, and queue statistics."""
    try:
        return analytics_service.get_lane_stats()
    except Exception as exc:
        logger.exception("Failed to fetch lane stats.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
