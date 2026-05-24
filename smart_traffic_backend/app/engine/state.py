"""Live in-memory intersection state for the running simulation."""

from collections import deque
import time

from app.core.config import settings
from app.engine.heuristic import PHASE_DEFINITIONS
from app.models.enums import AlgorithmType, Direction, PhaseID, RuleType, SimulationStatus, TrafficMode
from app.models.intersection import IntersectionStateSnapshot, LaneState, SimulationStats


class IntersectionState:
    """Mutable singleton-like state holder for the whole traffic intersection."""

    def __init__(self) -> None:
        """Initialize the state container and reset all values."""
        self.history: deque[IntersectionStateSnapshot] = deque(maxlen=50)
        self.phase_distribution: dict[PhaseID, int] = {phase: 0 for phase in PhaseID}
        self.reset()

    def reset(self) -> None:
        """Reset the full simulation state back to default values."""
        self.current_phase: PhaseID = PhaseID.NS_GREEN
        self.phase_timer: int = 0
        self.red_timers: dict[str, int] = {direction.value: 0 for direction in Direction}

        self.queues: dict[str, int] = {direction.value: 0 for direction in Direction}
        self.fixed_timer_queues: dict[str, int] = {direction.value: 0 for direction in Direction}
        self.lane_wait_times: dict[str, float] = {direction.value: 0.0 for direction in Direction}
        self.lane_cumulative_wait_seconds: dict[str, float] = {
            direction.value: 0.0 for direction in Direction
        }

        self.total_arrived: dict[str, int] = {direction.value: 0 for direction in Direction}
        self.total_cleared: dict[str, int] = {direction.value: 0 for direction in Direction}

        self.tick: int = 0
        self.status: SimulationStatus = SimulationStatus.STOPPED
        self.mode: TrafficMode = TrafficMode.NORMAL
        self.algorithm: AlgorithmType = AlgorithmType.GREEDY

        self.emergency_direction: str | None = None
        self.pedestrian_requested: bool = False

        self.last_decision_reason: str = "Simulation initialized."
        self.last_rule_triggered: RuleType | None = None

        self.phase_switch_count: int = 0
        self.peak_queue: int = 0
        self.fixed_timer_phase: PhaseID = PhaseID.NS_GREEN
        self.fixed_timer_tick: int = 0

        self.cumulative_wait_seconds: float = 0.0
        self.cumulative_queue_length: float = 0.0
        self.fixed_timer_cumulative_wait_seconds: float = 0.0
        self.fixed_timer_total_cleared: int = 0
        self.rule_override_count: int = 0
        self.emergency_override_count: int = 0
        self.pedestrian_phase_count: int = 0

        self.phase_distribution = {phase: 0 for phase in PhaseID}
        self.history.clear()

        self.stats: SimulationStats = SimulationStats(
            total_ticks=0,
            total_vehicles_arrived=0,
            total_vehicles_cleared=0,
            average_queue_length=0.0,
            average_wait_time_seconds=0.0,
            peak_queue_length=0,
            phase_switch_count=0,
            emergency_overrides=0,
            pedestrian_phases=0,
            ai_throughput=0,
            fixed_timer_throughput=0,
            efficiency_gain_percent=0.0,
        )
        self.record_snapshot()

    def to_snapshot(self) -> IntersectionStateSnapshot:
        """Convert the live state into a serializable snapshot model."""
        current_phase = PhaseID(self.current_phase)
        lanes = {
            direction.value: LaneState(
                direction=direction,
                queue_length=self.queues[direction.value],
                total_vehicles_arrived=self.total_arrived[direction.value],
                total_vehicles_cleared=self.total_cleared[direction.value],
                current_wait_time_seconds=self.lane_wait_times[direction.value],
                is_green=self.is_lane_green(direction.value),
                is_emergency=self.emergency_direction == direction.value,
            )
            for direction in Direction
        }
        return IntersectionStateSnapshot(
            tick=self.tick,
            timestamp=time.time(),
            current_phase=current_phase,
            current_phase_name=PHASE_DEFINITIONS[current_phase].name,
            phase_duration_seconds=self.phase_timer,
            lanes=lanes,
            total_vehicles_waiting=self.get_total_waiting(),
            mode=self.mode,
            status=self.status,
            emergency_direction=self.emergency_direction,
            pedestrian_requested=self.pedestrian_requested,
            ai_decision_reason=self.last_decision_reason,
            rule_triggered=self.last_rule_triggered,
            algorithm=self.algorithm,
        )

    def get_arrival_rate(self) -> float:
        """Return the configured expected arrival rate for the current traffic mode."""
        if self.mode == TrafficMode.RUSH_HOUR:
            return settings.default_arrival_rate_rush
        if self.mode == TrafficMode.NIGHT:
            return settings.default_arrival_rate_night
        return settings.default_arrival_rate_normal

    def get_total_waiting(self) -> int:
        """Return the total number of vehicles currently queued across all lanes."""
        return sum(self.queues.values())

    def is_lane_green(self, direction: str) -> bool:
        """Return whether a lane is currently served by the active phase."""
        phase = PHASE_DEFINITIONS[PhaseID(self.current_phase)]
        green_directions = {
            item if isinstance(item, str) else item.value for item in phase.green_directions
        }
        return direction in green_directions

    def update_stats(self) -> None:
        """Recompute all aggregate statistics from the current counters."""
        total_arrived = sum(self.total_arrived.values())
        total_cleared = sum(self.total_cleared.values())
        average_queue_length = self.cumulative_queue_length / self.tick if self.tick else 0.0
        average_wait_time = (
            self.cumulative_wait_seconds / total_cleared if total_cleared else 0.0
        )
        if self.fixed_timer_total_cleared:
            efficiency_gain = (
                (total_cleared - self.fixed_timer_total_cleared)
                / self.fixed_timer_total_cleared
            ) * 100
        else:
            efficiency_gain = 100.0 if total_cleared else 0.0

        self.stats = SimulationStats(
            total_ticks=self.tick,
            total_vehicles_arrived=total_arrived,
            total_vehicles_cleared=total_cleared,
            average_queue_length=average_queue_length,
            average_wait_time_seconds=average_wait_time,
            peak_queue_length=self.peak_queue,
            phase_switch_count=self.phase_switch_count,
            emergency_overrides=self.emergency_override_count,
            pedestrian_phases=self.pedestrian_phase_count,
            ai_throughput=total_cleared,
            fixed_timer_throughput=self.fixed_timer_total_cleared,
            efficiency_gain_percent=efficiency_gain,
        )

    def record_snapshot(self) -> None:
        """Append the current state snapshot to the circular history buffer."""
        self.history.append(self.to_snapshot())
