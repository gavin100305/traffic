"""Manual control and override API routes."""

from fastapi import APIRouter, Depends, HTTPException

from app.api import get_simulation_service
from app.core.exceptions import ControlActionError
from app.core.logging_config import get_logger
from app.models.intersection import (
    AddVehiclesRequest,
    EmergencyRequest,
    ModeUpdateRequest,
    PhaseOverrideRequest,
    SimulationResponse,
)
from app.services.simulation_service import SimulationService


logger = get_logger(__name__)
router = APIRouter(tags=["control"])


@router.post("/vehicles", response_model=SimulationResponse)
async def add_vehicles(
    payload: AddVehiclesRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Add vehicles to a single lane queue."""
    try:
        lane_state = await simulation_service.add_vehicles(payload.direction, payload.count)
        return SimulationResponse(
            success=True,
            message=f"Added vehicles to lane {payload.direction}.",
            data=lane_state.model_dump(),
        )
    except ControlActionError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to add vehicles.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/emergency", response_model=SimulationResponse)
async def trigger_emergency(
    payload: EmergencyRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Set an emergency override lane."""
    try:
        snapshot = await simulation_service.trigger_emergency(payload.direction)
        return SimulationResponse(
            success=True,
            message="Emergency flag set.",
            data={
                "emergency_direction": snapshot.emergency_direction,
                "current_phase": snapshot.current_phase,
                "current_phase_name": snapshot.current_phase_name,
            },
        )
    except Exception as exc:
        logger.exception("Failed to set emergency flag.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.delete("/emergency", response_model=SimulationResponse)
async def clear_emergency(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Clear the emergency override flag."""
    try:
        snapshot = await simulation_service.clear_emergency()
        return SimulationResponse(
            success=True,
            message="Emergency flag cleared.",
            data={"emergency_direction": snapshot.emergency_direction},
        )
    except Exception as exc:
        logger.exception("Failed to clear emergency flag.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/pedestrian", response_model=SimulationResponse)
async def request_pedestrian(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Queue a pedestrian crossing request."""
    try:
        snapshot = await simulation_service.request_pedestrian_crossing()
        return SimulationResponse(
            success=True,
            message="Pedestrian crossing requested.",
            data={"pedestrian_requested": snapshot.pedestrian_requested},
        )
    except Exception as exc:
        logger.exception("Failed to request pedestrian crossing.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/phase-override", response_model=SimulationResponse)
async def phase_override(
    payload: PhaseOverrideRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Manually override the current traffic phase."""
    try:
        snapshot = await simulation_service.override_phase(payload.phase_id, payload.reason)
        logger.info("Manual phase override applied: %s", payload.reason)
        return SimulationResponse(
            success=True,
            message="Phase overridden.",
            data={
                "current_phase": snapshot.current_phase,
                "current_phase_name": snapshot.current_phase_name,
                "reason": payload.reason,
            },
        )
    except Exception as exc:
        logger.exception("Failed to apply phase override.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.put("/mode", response_model=SimulationResponse)
async def update_control_mode(
    payload: ModeUpdateRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Update the traffic mode from the control API."""
    try:
        snapshot = await simulation_service.set_mode(payload.mode)
        return SimulationResponse(success=True, message="Mode updated.", data=snapshot.model_dump())
    except Exception as exc:
        logger.exception("Failed to update control mode.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
