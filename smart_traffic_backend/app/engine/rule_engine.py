"""Rule-based expert system that can override AI traffic decisions."""

from dataclasses import dataclass
import math

from app.core.config import settings
from app.models.enums import Direction, PhaseID, RuleType, TrafficMode


@dataclass
class RuleDecision:
    """Represents a rule-engine override decision."""

    override_phase: PhaseID
    rule_triggered: RuleType
    reason: str
    priority: int


class RuleEngine:
    """Evaluate traffic control rules in strict priority order."""

    def evaluate(self, state: "IntersectionState") -> RuleDecision | None:
        """Evaluate all rules and return the first matching override decision."""
        emergency_decision = self._rule_emergency_override(state)
        if emergency_decision is not None:
            return emergency_decision

        min_green_decision = self._rule_min_green_time(state)
        if min_green_decision is not None:
            return min_green_decision

        pedestrian_decision = self._rule_pedestrian_request(state)
        if pedestrian_decision is not None:
            return pedestrian_decision

        critical_queue_decision = self._rule_critical_queue(state)
        if critical_queue_decision is not None:
            return critical_queue_decision

        starvation_decision = self._rule_starvation_prevention(state)
        if starvation_decision is not None:
            return starvation_decision

        night_mode_decision = self._rule_night_mode_extension(state)
        if night_mode_decision is not None:
            return night_mode_decision

        return None

    def _rule_emergency_override(self, state: "IntersectionState") -> RuleDecision | None:
        """Apply the emergency override rule with the highest priority."""
        if state.emergency_direction is None:
            return None
        phase = self._phase_for_direction(state.emergency_direction)
        return RuleDecision(
            override_phase=phase,
            rule_triggered=RuleType.EMERGENCY_OVERRIDE,
            reason=(
                f"RULE: Emergency vehicle on lane {state.emergency_direction} — "
                "immediate green override"
            ),
            priority=1,
        )

    def _rule_min_green_time(self, state: "IntersectionState") -> RuleDecision | None:
        """Prevent switching before the minimum green time has elapsed."""
        if state.phase_timer >= settings.min_green_time_seconds:
            return None
        return RuleDecision(
            override_phase=PhaseID(state.current_phase),
            rule_triggered=RuleType.MIN_GREEN_TIME,
            reason=(
                f"RULE: Min green time not met "
                f"({state.phase_timer}/{settings.min_green_time_seconds}s) — holding phase"
            ),
            priority=2,
        )

    def _rule_pedestrian_request(self, state: "IntersectionState") -> RuleDecision | None:
        """Serve a pedestrian request once the minimum green time has been satisfied."""
        if not state.pedestrian_requested:
            return None
        if state.phase_timer < settings.min_green_time_seconds:
            return None
        return RuleDecision(
            override_phase=PhaseID.PEDESTRIAN,
            rule_triggered=RuleType.PEDESTRIAN_REQUEST,
            reason="RULE: Pedestrian crossing requested — switching to pedestrian phase",
            priority=3,
        )

    def _rule_critical_queue(self, state: "IntersectionState") -> RuleDecision | None:
        """Serve the most overloaded lane when queues reach a critical threshold."""
        if state.phase_timer < settings.min_green_time_seconds:
            return None
        threshold = math.ceil(settings.max_queue_size * 0.75)
        critical_lanes = [
            (direction, count)
            for direction, count in state.queues.items()
            if count >= threshold
        ]
        if not critical_lanes:
            return None
        direction, count = max(critical_lanes, key=lambda item: item[1])
        return RuleDecision(
            override_phase=self._phase_for_direction(direction),
            rule_triggered=RuleType.CRITICAL_QUEUE,
            reason=(
                f"RULE: Critical queue on lane {direction} ({count} vehicles) — emergency serve"
            ),
            priority=4,
        )

    def _rule_starvation_prevention(self, state: "IntersectionState") -> RuleDecision | None:
        """Force service for any lane that has been red too long."""
        if state.phase_timer < settings.min_green_time_seconds:
            return None
        starved_lanes = [
            (direction, red_time)
            for direction, red_time in state.red_timers.items()
            if red_time >= settings.max_red_time_seconds
        ]
        if not starved_lanes:
            return None
        direction, red_time = max(starved_lanes, key=lambda item: item[1])
        return RuleDecision(
            override_phase=self._phase_for_direction(direction),
            rule_triggered=RuleType.STARVATION_PREVENTION,
            reason=(
                f"RULE: Starvation detected — lane {direction} red for {red_time}s — "
                "forcing green"
            ),
            priority=5,
        )

    def _rule_night_mode_extension(self, state: "IntersectionState") -> RuleDecision | None:
        """Keep the current phase active in night mode once the extension rule applies."""
        if state.mode != TrafficMode.NIGHT:
            return None
        if state.phase_timer < 30:
            return None
        return RuleDecision(
            override_phase=PhaseID(state.current_phase),
            rule_triggered=RuleType.MIN_GREEN_TIME,
            reason="RULE: Night mode — extending phase to 30s minimum",
            priority=6,
        )

    def _phase_for_direction(self, direction: str) -> PhaseID:
        """Map a lane direction to the phase that serves it."""
        if direction in {Direction.NORTH.value, Direction.SOUTH.value}:
            return PhaseID.NS_GREEN
        return PhaseID.EW_GREEN
