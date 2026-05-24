"""Service helpers for analytics and reporting endpoints."""

from app.engine.state import IntersectionState
from app.models.enums import Direction
from app.models.intersection import IntersectionStateSnapshot, SimulationStats


class AnalyticsService:
    """Compute analytics views from the live in-memory state."""

    def __init__(self, state: IntersectionState) -> None:
        """Create the analytics service for a shared state instance."""
        self.state = state

    def get_stats(self) -> SimulationStats:
        """Return the latest aggregate simulation statistics."""
        self.state.update_stats()
        return self.state.stats

    def get_comparison(self) -> dict[str, float | int]:
        """Return the AI-versus-fixed-timer comparison metrics."""
        self.state.update_stats()
        fixed_timer_average_wait = (
            self.state.fixed_timer_cumulative_wait_seconds / self.state.fixed_timer_total_cleared
            if self.state.fixed_timer_total_cleared
            else 0.0
        )
        return {
            "ai_vehicles_cleared": self.state.stats.ai_throughput,
            "fixed_timer_vehicles_cleared": self.state.stats.fixed_timer_throughput,
            "ai_average_wait": round(self.state.stats.average_wait_time_seconds, 2),
            "fixed_timer_average_wait": round(fixed_timer_average_wait, 2),
            "efficiency_gain_percent": round(self.state.stats.efficiency_gain_percent, 2),
            "total_ticks": self.state.stats.total_ticks,
            "phase_switches": self.state.stats.phase_switch_count,
            "rule_overrides": self.state.rule_override_count,
        }

    def get_history(self) -> list[IntersectionStateSnapshot]:
        """Return the circular history buffer as a list of snapshots."""
        return list(self.state.history)

    def get_phase_distribution(self) -> dict[str, int]:
        """Return tick counts for each phase."""
        return {phase.name: count for phase, count in self.state.phase_distribution.items()}

    def get_lane_stats(self) -> dict[str, dict[str, float | int]]:
        """Return per-lane analytics for arrival, clearance, wait, and queue size."""
        lane_stats: dict[str, dict[str, float | int]] = {}
        for direction in Direction:
            key = direction.value
            total_cleared = self.state.total_cleared[key]
            lane_stats[key] = {
                "total_arrived": self.state.total_arrived[key],
                "total_cleared": total_cleared,
                "avg_wait": round(
                    self.state.lane_cumulative_wait_seconds[key] / total_cleared
                    if total_cleared
                    else 0.0,
                    2,
                ),
                "current_queue": self.state.queues[key],
            }
        return lane_stats
