"""Heuristic scoring functions for traffic phase selection."""

from app.core.config import settings
from app.models.enums import Direction, PhaseID
from app.models.intersection import PhaseDefinition


PHASE_DEFINITIONS: dict[PhaseID, PhaseDefinition] = {
    PhaseID.NS_GREEN: PhaseDefinition(
        phase_id=PhaseID.NS_GREEN,
        name="North-South Through",
        green_directions=[Direction.NORTH, Direction.SOUTH],
        min_duration_seconds=settings.min_green_time_seconds,
        max_duration_seconds=45,
        description="North and South traffic move while East and West hold red.",
    ),
    PhaseID.EW_GREEN: PhaseDefinition(
        phase_id=PhaseID.EW_GREEN,
        name="East-West Through",
        green_directions=[Direction.EAST, Direction.WEST],
        min_duration_seconds=settings.min_green_time_seconds,
        max_duration_seconds=45,
        description="East and West traffic move while North and South hold red.",
    ),
    PhaseID.NS_LEFT: PhaseDefinition(
        phase_id=PhaseID.NS_LEFT,
        name="North-South Protected Left",
        green_directions=[Direction.NORTH, Direction.SOUTH],
        min_duration_seconds=settings.min_green_time_seconds,
        max_duration_seconds=20,
        description="Protected turn-style service for North and South approaches.",
    ),
    PhaseID.PEDESTRIAN: PhaseDefinition(
        phase_id=PhaseID.PEDESTRIAN,
        name="Pedestrian Crossing",
        green_directions=[],
        min_duration_seconds=settings.min_green_time_seconds,
        max_duration_seconds=25,
        description="All vehicle approaches hold red while pedestrians cross.",
    ),
}


def _phase_lane_sets(phase_id: PhaseID) -> tuple[list[str], list[str]]:
    """Return the green and red lane sets for a given phase."""
    phase = PHASE_DEFINITIONS[PhaseID(phase_id)]
    green_lanes = [
        direction if isinstance(direction, str) else direction.value
        for direction in phase.green_directions
    ]
    red_lanes = [direction.value for direction in Direction if direction.value not in green_lanes]
    return green_lanes, red_lanes


def heuristic_queue_length(queues: dict[str, int | float], phase_id: PhaseID) -> float:
    """Score a phase by rewarding green-lane queues and penalizing red-lane queues."""
    green_lanes, red_lanes = _phase_lane_sets(phase_id)
    green_score = sum(float(queues.get(direction, 0)) for direction in green_lanes)
    red_penalty = 1.5 * sum(float(queues.get(direction, 0)) for direction in red_lanes)
    return green_score - red_penalty


def heuristic_weighted_wait(
    queues: dict[str, int | float],
    phase_id: PhaseID,
    wait_times: dict[str, int | float],
) -> float:
    """Score a phase by combining queue size with the current accumulated wait time."""
    green_lanes, red_lanes = _phase_lane_sets(phase_id)

    green_score = sum(
        float(queues.get(direction, 0)) * (1 + float(wait_times.get(direction, 0)) / 10)
        for direction in green_lanes
    )
    red_penalty = sum(
        float(queues.get(direction, 0))
        * (1 + float(wait_times.get(direction, 0)) / 10)
        * 1.5
        for direction in red_lanes
    )
    return green_score - red_penalty


def heuristic_throughput(
    queues: dict[str, int | float],
    phase_id: PhaseID,
    vehicles_per_tick: int,
) -> float:
    """Estimate how many vehicles can be cleared in a single tick by a phase."""
    green_lanes, _ = _phase_lane_sets(phase_id)
    return sum(
        min(float(queues.get(direction, 0)), float(vehicles_per_tick))
        for direction in green_lanes
    )


def heuristic_combined(
    queues: dict[str, int | float],
    phase_id: PhaseID,
    wait_times: dict[str, int | float],
) -> float:
    """Blend queue length, weighted waiting, and throughput into one heuristic score."""
    queue_score = heuristic_queue_length(queues, phase_id)
    wait_score = heuristic_weighted_wait(queues, phase_id, wait_times)
    throughput_score = heuristic_throughput(
        queues,
        phase_id,
        settings.vehicles_cleared_per_green_tick,
    )
    return (0.4 * queue_score) + (0.4 * wait_score) + (0.2 * throughput_score)
