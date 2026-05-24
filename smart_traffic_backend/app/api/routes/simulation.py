"""Simulation control API routes."""

# pyrefly: ignore [missing-import]
from fastapi import APIRouter, Depends, HTTPException, status

from app.api import get_simulation_service, get_state
from app.core.exceptions import SimulationStateError
from app.core.logging_config import get_logger
from app.models.intersection import (
    AlgorithmUpdateRequest,
    IntersectionStateSnapshot,
    ModeUpdateRequest,
    SimulationResponse,
    StartSimulationRequest,
)
from app.services.simulation_service import SimulationService


logger = get_logger(__name__)
router = APIRouter(tags=["simulation"])


@router.post("/start", response_model=SimulationResponse)
async def start_simulation(
    payload: StartSimulationRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Start the simulation loop."""
    try:
        snapshot = await simulation_service.start_simulation(payload.mode, payload.algorithm)
        return SimulationResponse(success=True, message="Simulation started.", data=snapshot.model_dump())
    except SimulationStateError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to start simulation.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/stop", response_model=SimulationResponse)
async def stop_simulation(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Stop the simulation and return the current snapshot (with status=stopped)."""
    try:
        snapshot = await simulation_service.stop_simulation()
        return SimulationResponse(success=True, message="Simulation stopped.", data=snapshot.model_dump())
    except Exception as exc:
        logger.exception("Failed to stop simulation.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/pause", response_model=SimulationResponse)
async def pause_simulation(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Pause the simulation loop."""
    try:
        snapshot = await simulation_service.pause_simulation()
        return SimulationResponse(success=True, message="Simulation paused.", data=snapshot.model_dump())
    except SimulationStateError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to pause simulation.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/resume", response_model=SimulationResponse)
async def resume_simulation(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Resume a paused simulation."""
    try:
        snapshot = await simulation_service.resume_simulation()
        return SimulationResponse(success=True, message="Simulation resumed.", data=snapshot.model_dump())
    except SimulationStateError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Failed to resume simulation.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/status", response_model=IntersectionStateSnapshot)
async def get_simulation_status(
    state=Depends(get_state),
) -> IntersectionStateSnapshot:
    """Return the current simulation snapshot."""
    try:
        return state.to_snapshot()
    except Exception as exc:
        logger.exception("Failed to fetch simulation status.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/reset", response_model=SimulationResponse)
async def reset_simulation(
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Stop and reset the simulation state."""
    try:
        snapshot = await simulation_service.reset_simulation()
        return SimulationResponse(success=True, message="Simulation reset.", data=snapshot.model_dump())
    except Exception as exc:
        logger.exception("Failed to reset simulation.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.put("/mode", response_model=SimulationResponse)
async def update_mode(
    payload: ModeUpdateRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Change the active traffic mode."""
    try:
        snapshot = await simulation_service.set_mode(payload.mode)
        return SimulationResponse(success=True, message="Mode updated.", data=snapshot.model_dump())
    except Exception as exc:
        logger.exception("Failed to update mode.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.put("/algorithm", response_model=SimulationResponse)
async def update_algorithm(
    payload: AlgorithmUpdateRequest,
    simulation_service: SimulationService = Depends(get_simulation_service),
) -> SimulationResponse:
    """Change the active AI algorithm."""
    try:
        snapshot = await simulation_service.set_algorithm(payload.algorithm)
        return SimulationResponse(success=True, message="Algorithm updated.", data=snapshot.model_dump())
    except Exception as exc:
        logger.exception("Failed to update algorithm.")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
