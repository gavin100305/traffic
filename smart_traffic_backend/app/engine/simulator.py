"""Async simulation engine that advances the intersection state each tick."""

import asyncio
import math
import random

from app.core.config import settings
from app.core.logging_config import get_logger
from app.engine.heuristic import PHASE_DEFINITIONS
from app.engine.rule_engine import RuleDecision, RuleEngine
from app.engine.search import AStarSearch, BreadthFirstSearch, GreedyBestFirstSearch, get_search_algorithm
from app.engine.state import IntersectionState
from app.models.enums import AlgorithmType, Direction, PhaseID, RuleType, SimulationStatus, TrafficMode


logger = get_logger(__name__)


class SimulationEngine:
    """Drive the traffic simulation loop and apply all state mutations safely."""

    def __init__(self, state: IntersectionState, rule_engine: RuleEngine) -> None:
        """Initialize the engine with shared state and supporting components."""
        self.state = state
        self.rule_engine = rule_engine
        self._lock = asyncio.Lock()
        self._task: asyncio.Task[None] | None = None
        self._random = random.Random(42)

    async def start(self) -> None:
        """Start the simulation loop if it is not already running."""
        async with self._lock:
            self.state.status = SimulationStatus.RUNNING
            self.state.last_decision_reason = "Simulation started."
            if self._task is None or self._task.done():
                self._task = asyncio.create_task(self.run_loop())

    async def stop(self) -> None:
        """Stop the simulation loop and cancel the background task cleanly."""
        task_to_cancel: asyncio.Task[None] | None
        async with self._lock:
            self.state.status = SimulationStatus.STOPPED
            self.state.last_decision_reason = "Simulation stopped."
            task_to_cancel = self._task
            self._task = None

        if task_to_cancel is not None:
            task_to_cancel.cancel()
            await asyncio.gather(task_to_cancel, return_exceptions=True)

    async def pause(self) -> None:
        """Pause ticking while preserving the current simulation state."""
        async with self._lock:
            self.state.status = SimulationStatus.PAUSED
            self.state.last_decision_reason = "Simulation paused."

    async def resume(self) -> None:
        """Resume the simulation after a pause."""
        async with self._lock:
            self.state.status = SimulationStatus.RUNNING
            self.state.last_decision_reason = "Simulation resumed."
            should_restart = self._task is None or self._task.done()

        if should_restart:
            self._task = asyncio.create_task(self.run_loop())

    async def run_loop(self) -> None:
        """Run the main async tick loop until the simulation is stopped."""
        from app.api.websocket import manager

        interval_seconds = settings.simulation_tick_interval_ms / 1000
        try:
            while self.state.status != SimulationStatus.STOPPED:
                if self.state.status == SimulationStatus.PAUSED:
                    await asyncio.sleep(interval_seconds)
                    continue

                try:
                    await self.tick()
                    await manager.broadcast(self.state.to_snapshot().model_dump())
                except Exception:
                    logger.exception("Simulation loop error during tick processing.")

                await asyncio.sleep(interval_seconds)
        except asyncio.CancelledError:
            logger.debug("Simulation loop cancelled.")
            raise

    async def tick(self) -> None:
        """Advance the simulation by a single deterministic time step."""
        async with self._lock:
            arrivals_per_lane = self._apply_vehicle_arrivals()

            rule_decision = self.rule_engine.evaluate(self.state)
            if rule_decision is not None:
                self._apply_rule_decision(rule_decision)
            else:
                self._apply_ai_decision()

            self._clear_green_lane_vehicles()
            self._simulate_fixed_timer(arrivals_per_lane)
            self._update_timers_and_waits()
            self._update_analytics()

    async def add_vehicles(self, direction: str, count: int) -> None:
        """Manually add vehicles to a lane queue."""
        async with self._lock:
            current = self.state.queues[direction]
            applied_count = min(settings.max_queue_size - current, count)
            self.state.queues[direction] = current + applied_count
            self.state.fixed_timer_queues[direction] = min(
                settings.max_queue_size,
                self.state.fixed_timer_queues[direction] + applied_count,
            )
            self.state.total_arrived[direction] += applied_count
            self.state.last_decision_reason = (
                f"Manual control added {applied_count} vehicles to lane {direction}."
            )
            self.state.record_snapshot()

    async def trigger_emergency(self, direction: str) -> None:
        """Set the active emergency direction for the next rule-engine evaluation."""
        async with self._lock:
            self.state.emergency_direction = direction
            self.state.last_decision_reason = f"Emergency override requested for lane {direction}."
            self.state.record_snapshot()

    async def request_pedestrian(self) -> None:
        """Request a pedestrian crossing phase."""
        async with self._lock:
            self.state.pedestrian_requested = True
            self.state.last_decision_reason = "Pedestrian crossing requested."
            self.state.record_snapshot()

    async def clear_emergency(self) -> None:
        """Clear the active emergency override flag."""
        async with self._lock:
            self.state.emergency_direction = None
            self.state.last_decision_reason = "Emergency override cleared."
            self.state.record_snapshot()

    async def set_mode(self, mode: TrafficMode) -> None:
        """Change the live traffic demand mode."""
        async with self._lock:
            self.state.mode = TrafficMode(mode)
            self.state.last_decision_reason = f"Traffic mode changed to {self.state.mode.value}."
            self.state.record_snapshot()

    async def set_algorithm(self, algorithm: AlgorithmType) -> None:
        """Change the active AI search algorithm."""
        async with self._lock:
            self.state.algorithm = AlgorithmType(algorithm)
            self.state.last_decision_reason = (
                f"Decision algorithm changed to {self.state.algorithm.value}."
            )
            self.state.record_snapshot()

    async def override_phase(self, phase_id: PhaseID, reason: str = "Manual phase override") -> None:
        """Force a signal phase immediately, bypassing AI and rules."""
        async with self._lock:
            self._set_phase(PhaseID(phase_id))
            self.state.last_rule_triggered = None
            self.state.last_decision_reason = f"Manual override: {reason}"
            self.state.record_snapshot()

    def _apply_vehicle_arrivals(self) -> dict[str, int]:
        """Randomly add incoming vehicles to each lane for the current tick."""
        arrival_rate = self.state.get_arrival_rate()
        arrivals_per_lane: dict[str, int] = {direction.value: 0 for direction in Direction}

        for direction in Direction:
            key = direction.value
            if self._random.random() <= arrival_rate:
                arriving = max(
                    1,
                    math.ceil(self._random.random() * settings.max_vehicles_per_arrival),
                )
                available_capacity = settings.max_queue_size - self.state.queues[key]
                applied_arrivals = max(0, min(arriving, available_capacity))
                if applied_arrivals:
                    self.state.queues[key] += applied_arrivals
                    self.state.fixed_timer_queues[key] = min(
                        settings.max_queue_size,
                        self.state.fixed_timer_queues[key] + applied_arrivals,
                    )
                    self.state.total_arrived[key] += applied_arrivals
                    arrivals_per_lane[key] = applied_arrivals
        return arrivals_per_lane

    def _apply_rule_decision(self, decision: RuleDecision) -> None:
        """Apply a rule-engine override to the live state."""
        previous_phase = self.state.current_phase
        if decision.override_phase != previous_phase:
            self._set_phase(decision.override_phase)
        self.state.last_decision_reason = decision.reason
        self.state.last_rule_triggered = decision.rule_triggered
        self.state.rule_override_count += 1

        if decision.rule_triggered == RuleType.EMERGENCY_OVERRIDE:
            self.state.emergency_override_count += 1
        if decision.override_phase == PhaseID.PEDESTRIAN:
            self.state.pedestrian_requested = False

    def _apply_ai_decision(self) -> None:
        """Run the selected AI algorithm and update the active phase if needed."""
        algorithm = get_search_algorithm(self.state.algorithm)
        common_kwargs = {
            "queues": self.state.queues.copy(),
            "current_phase": PhaseID(self.state.current_phase),
            "phase_timer": self.state.phase_timer,
            "wait_times": self.state.lane_wait_times.copy(),
            "pedestrian_requested": self.state.pedestrian_requested,
            "arrival_rate": self.state.get_arrival_rate(),
        }

        if isinstance(algorithm, GreedyBestFirstSearch):
            result = algorithm.search(**common_kwargs)
        elif isinstance(algorithm, AStarSearch):
            result = algorithm.search(**common_kwargs, lookahead_depth=3)
        elif isinstance(algorithm, BreadthFirstSearch):
            result = algorithm.search(**common_kwargs, max_depth=2)
        else:
            result = GreedyBestFirstSearch().search(**common_kwargs)

        if (
            result.chosen_phase != self.state.current_phase
            and self.state.phase_timer >= settings.min_green_time_seconds
        ):
            self._set_phase(result.chosen_phase)
            if result.chosen_phase == PhaseID.PEDESTRIAN:
                self.state.pedestrian_requested = False

        self.state.last_decision_reason = result.reason
        self.state.last_rule_triggered = None

    def _clear_green_lane_vehicles(self) -> None:
        """Clear vehicles from the currently green lanes."""
        phase = PHASE_DEFINITIONS[PhaseID(self.state.current_phase)]
        green_lanes = {
            direction if isinstance(direction, str) else direction.value
            for direction in phase.green_directions
        }
        for direction in green_lanes:
            current_queue = self.state.queues[direction]
            cleared = min(current_queue, settings.vehicles_cleared_per_green_tick)
            self.state.queues[direction] -= cleared
            self.state.total_cleared[direction] += cleared

    def _simulate_fixed_timer(self, arrivals_per_lane: dict[str, int]) -> None:
        """Simulate the same tick under a simple fixed-timer baseline."""
        del arrivals_per_lane

        if self.state.fixed_timer_tick >= 15:
            self.state.fixed_timer_phase = (
                PhaseID.EW_GREEN
                if self.state.fixed_timer_phase == PhaseID.NS_GREEN
                else PhaseID.NS_GREEN
            )
            self.state.fixed_timer_tick = 0

        phase = PHASE_DEFINITIONS[self.state.fixed_timer_phase]
        green_lanes = {
            direction if isinstance(direction, str) else direction.value
            for direction in phase.green_directions
        }

        for direction in green_lanes:
            current_queue = self.state.fixed_timer_queues[direction]
            cleared = min(current_queue, settings.vehicles_cleared_per_green_tick)
            self.state.fixed_timer_queues[direction] -= cleared
            self.state.fixed_timer_total_cleared += cleared

        self.state.fixed_timer_tick += 1

    def _update_timers_and_waits(self) -> None:
        """Update timers, lane waits, and phase distribution after a tick completes."""
        self.state.phase_timer += 1
        for direction in Direction:
            key = direction.value
            if self.state.is_lane_green(key):
                self.state.red_timers[key] = 0
            else:
                self.state.red_timers[key] += 1

            if self.state.queues[key] > 0:
                self.state.lane_wait_times[key] += 1
            else:
                self.state.lane_wait_times[key] = 0.0

        self.state.tick += 1
        self.state.phase_distribution[PhaseID(self.state.current_phase)] += 1

    def _update_analytics(self) -> None:
        """Refresh cumulative metrics and append the latest state snapshot to history."""
        total_waiting = self.state.get_total_waiting()
        fixed_timer_waiting = sum(self.state.fixed_timer_queues.values())

        self.state.cumulative_queue_length += total_waiting
        self.state.cumulative_wait_seconds += total_waiting
        self.state.fixed_timer_cumulative_wait_seconds += fixed_timer_waiting

        for direction in Direction:
            key = direction.value
            self.state.lane_cumulative_wait_seconds[key] += self.state.queues[key]

        self.state.peak_queue = max(self.state.peak_queue, total_waiting)
        self.state.update_stats()
        self.state.record_snapshot()

    def _set_phase(self, phase_id: PhaseID) -> None:
        """Switch phases and reset phase-local timers when the phase changes."""
        if self.state.current_phase == phase_id:
            return
        self.state.current_phase = PhaseID(phase_id)
        self.state.phase_timer = 0
        self.state.phase_switch_count += 1
        if phase_id == PhaseID.PEDESTRIAN:
            self.state.pedestrian_phase_count += 1
