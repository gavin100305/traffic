"""Pydantic models representing intersection state and API payloads."""

from pydantic import BaseModel, ConfigDict, Field

from app.core.config import settings
from app.models.enums import (
    AlgorithmType,
    Direction,
    PhaseID,
    RuleType,
    SimulationStatus,
    TrafficMode,
)


class PhaseDefinition(BaseModel):
    """Static configuration for a traffic signal phase."""

    phase_id: PhaseID
    name: str
    green_directions: list[Direction]
    min_duration_seconds: int
    max_duration_seconds: int
    description: str

    model_config = ConfigDict(use_enum_values=True)


class LaneState(BaseModel):
    """Real-time state for a single directional lane."""

    direction: Direction
    queue_length: int = Field(ge=0, le=settings.max_queue_size)
    total_vehicles_arrived: int = Field(ge=0)
    total_vehicles_cleared: int = Field(ge=0)
    current_wait_time_seconds: float = Field(ge=0)
    is_green: bool
    is_emergency: bool

    model_config = ConfigDict(use_enum_values=True)


class IntersectionStateSnapshot(BaseModel):
    """Serializable snapshot of the entire intersection state."""

    tick: int = Field(ge=0)
    timestamp: float
    current_phase: PhaseID
    current_phase_name: str
    phase_duration_seconds: int = Field(ge=0)
    lanes: dict[str, LaneState]
    total_vehicles_waiting: int = Field(ge=0)
    mode: TrafficMode
    status: SimulationStatus
    emergency_direction: str | None = None
    pedestrian_requested: bool
    ai_decision_reason: str
    rule_triggered: RuleType | None = None
    algorithm: AlgorithmType

    model_config = ConfigDict(use_enum_values=True)


class SimulationStats(BaseModel):
    """Aggregate statistics produced by the simulation."""

    total_ticks: int = Field(ge=0)
    total_vehicles_arrived: int = Field(ge=0)
    total_vehicles_cleared: int = Field(ge=0)
    average_queue_length: float = Field(ge=0)
    average_wait_time_seconds: float = Field(ge=0)
    peak_queue_length: int = Field(ge=0)
    phase_switch_count: int = Field(ge=0)
    emergency_overrides: int = Field(ge=0)
    pedestrian_phases: int = Field(ge=0)
    ai_throughput: int = Field(ge=0)
    fixed_timer_throughput: int = Field(ge=0)
    efficiency_gain_percent: float

    model_config = ConfigDict(use_enum_values=True)


class StartSimulationRequest(BaseModel):
    """Request payload for starting the simulation."""

    mode: TrafficMode
    algorithm: AlgorithmType

    model_config = ConfigDict(use_enum_values=True)


class AddVehiclesRequest(BaseModel):
    """Request payload for manually adding vehicles to a lane."""

    direction: Direction
    count: int = Field(ge=1, le=10)

    model_config = ConfigDict(use_enum_values=True)


class EmergencyRequest(BaseModel):
    """Request payload for setting an emergency lane override."""

    direction: Direction

    model_config = ConfigDict(use_enum_values=True)


class SimulationResponse(BaseModel):
    """Generic API response envelope for control endpoints."""

    success: bool
    message: str
    data: object | None = None

    model_config = ConfigDict(arbitrary_types_allowed=True)


class PhaseOverrideRequest(BaseModel):
    """Request payload for manually forcing a signal phase."""

    phase_id: PhaseID
    reason: str = Field(min_length=1, max_length=200)

    model_config = ConfigDict(use_enum_values=True)


class HealthResponse(BaseModel):
    """Health-check response payload."""

    status: str
    version: str
    uptime_seconds: float = Field(ge=0)
    simulation_status: SimulationStatus

    model_config = ConfigDict(use_enum_values=True)


class ModeUpdateRequest(BaseModel):
    """Request payload for changing traffic demand mode."""

    mode: TrafficMode

    model_config = ConfigDict(use_enum_values=True)


class AlgorithmUpdateRequest(BaseModel):
    """Request payload for changing the active decision algorithm."""

    algorithm: AlgorithmType

    model_config = ConfigDict(use_enum_values=True)
