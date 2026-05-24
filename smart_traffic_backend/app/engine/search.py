"""Traffic signal phase search algorithms."""

from collections import deque
from dataclasses import dataclass, field
import heapq

from app.core.config import settings
from app.engine.heuristic import (
    PHASE_DEFINITIONS,
    heuristic_combined,
    heuristic_queue_length,
    heuristic_throughput,
    heuristic_weighted_wait,
)
from app.models.enums import AlgorithmType, Direction, PhaseID


@dataclass
class SearchResult:
    """Result returned by a search algorithm after evaluating candidate phases."""

    chosen_phase: PhaseID
    score: float
    reason: str
    algorithm: AlgorithmType
    candidates: list[dict]


@dataclass(order=True)
class _AStarNode:
    """Internal priority-queue node used by the A* search."""

    priority: float
    depth: int
    g_cost: float = field(compare=False)
    phase_id: PhaseID = field(compare=False)
    queues: dict[str, float] = field(compare=False)
    wait_times: dict[str, float] = field(compare=False)
    first_action: PhaseID | None = field(compare=False)
    path: tuple[PhaseID, ...] = field(compare=False)


def _candidate_phases(pedestrian_requested: bool) -> list[PhaseID]:
    """Return the legal candidate phases for the current search."""
    phases = [PhaseID.NS_GREEN, PhaseID.EW_GREEN, PhaseID.NS_LEFT]
    if pedestrian_requested:
        phases.append(PhaseID.PEDESTRIAN)
    return phases


def _project_state(
    queues: dict[str, int | float],
    wait_times: dict[str, int | float],
    phase_id: PhaseID,
    arrival_rate: float,
) -> tuple[dict[str, float], dict[str, float], float]:
    """Project one deterministic future tick for a candidate phase."""
    phase = PHASE_DEFINITIONS[PhaseID(phase_id)]
    green_lanes = {
        direction if isinstance(direction, str) else direction.value
        for direction in phase.green_directions
    }
    expected_arrivals = arrival_rate * settings.max_vehicles_per_arrival

    projected_queues: dict[str, float] = {}
    projected_wait_times: dict[str, float] = {}
    total_delay = 0.0

    for direction in Direction:
        key = direction.value
        current_queue = float(queues.get(key, 0))
        cleared = float(settings.vehicles_cleared_per_green_tick if key in green_lanes else 0)
        projected_queue = max(0.0, current_queue + expected_arrivals - cleared)
        projected_queue = min(float(settings.max_queue_size), projected_queue)
        projected_queues[key] = projected_queue

        current_wait = float(wait_times.get(key, 0))
        if projected_queue <= 0:
            projected_wait_times[key] = 0.0
        elif key in green_lanes:
            projected_wait_times[key] = max(0.0, current_wait * 0.5)
        else:
            projected_wait_times[key] = current_wait + 1.0

        total_delay += projected_queue

    return projected_queues, projected_wait_times, total_delay


class GreedyBestFirstSearch:
    """Greedy best-first search that chooses the best immediate phase."""

    def search(
        self,
        queues: dict[str, int | float],
        current_phase: PhaseID,
        phase_timer: int,
        wait_times: dict[str, int | float],
        pedestrian_requested: bool = False,
        arrival_rate: float | None = None,
    ) -> SearchResult:
        """Evaluate all candidate phases and return the highest-scoring immediate action."""
        candidates: list[dict] = []
        best_phase = PhaseID(current_phase)
        best_score = float("-inf")

        for phase_id in _candidate_phases(pedestrian_requested):
            queue_score = heuristic_queue_length(queues, phase_id)
            weighted_wait_score = heuristic_weighted_wait(queues, phase_id, wait_times)
            throughput_score = heuristic_throughput(
                queues,
                phase_id,
                settings.vehicles_cleared_per_green_tick,
            )
            combined_score = heuristic_combined(queues, phase_id, wait_times)
            candidate = {
                "phase_id": phase_id.name,
                "score": combined_score,
                "queue_score": queue_score,
                "weighted_wait_score": weighted_wait_score,
                "throughput_score": throughput_score,
                "phase_timer": phase_timer,
            }
            candidates.append(candidate)
            if combined_score > best_score:
                best_phase = phase_id
                best_score = combined_score

        reason = (
            f"Greedy search selected {best_phase.name} with the strongest immediate "
            f"heuristic score of {best_score:.2f}."
        )
        return SearchResult(
            chosen_phase=best_phase,
            score=best_score,
            reason=reason,
            algorithm=AlgorithmType.GREEDY,
            candidates=candidates,
        )


class AStarSearch:
    """A* phase planner with deterministic lookahead over future queue states."""

    def search(
        self,
        queues: dict[str, int | float],
        current_phase: PhaseID,
        phase_timer: int,
        wait_times: dict[str, int | float],
        lookahead_depth: int = 3,
        pedestrian_requested: bool = False,
        arrival_rate: float | None = None,
    ) -> SearchResult:
        """Search future phase sequences and return the first phase of the best path."""
        projected_arrival_rate = (
            arrival_rate
            if arrival_rate is not None
            else settings.default_arrival_rate_normal
        )
        root = _AStarNode(
            priority=0.0,
            depth=0,
            g_cost=0.0,
            phase_id=PhaseID(current_phase),
            queues={key: float(value) for key, value in queues.items()},
            wait_times={key: float(value) for key, value in wait_times.items()},
            first_action=None,
            path=(),
        )

        frontier: list[_AStarNode] = [root]
        visited_costs: dict[tuple[int, PhaseID, tuple[float, ...]], float] = {}
        candidates: list[dict] = []
        best_terminal_cost = float("inf")
        best_terminal_path: tuple[PhaseID, ...] = ()

        while frontier:
            node = heapq.heappop(frontier)
            if node.depth >= lookahead_depth:
                if node.priority < best_terminal_cost and node.path:
                    best_terminal_cost = node.priority
                    best_terminal_path = node.path
                continue

            for phase_id in _candidate_phases(pedestrian_requested):
                next_queues, next_wait_times, step_delay = _project_state(
                    node.queues,
                    node.wait_times,
                    phase_id,
                    projected_arrival_rate,
                )
                g_cost = node.g_cost + step_delay
                h_score = heuristic_combined(next_queues, phase_id, next_wait_times)
                f_cost = g_cost - h_score
                next_path = node.path + (phase_id,)
                first_action = node.first_action or phase_id
                state_key = (
                    node.depth + 1,
                    phase_id,
                    tuple(round(next_queues[direction.value], 2) for direction in Direction),
                )
                previous_cost = visited_costs.get(state_key)
                if previous_cost is not None and previous_cost <= f_cost:
                    continue
                visited_costs[state_key] = f_cost
                candidates.append(
                    {
                        "phase_id": phase_id.name,
                        "depth": node.depth + 1,
                        "g_cost": g_cost,
                        "h_score": h_score,
                        "f_cost": f_cost,
                        "first_action": first_action.name,
                        "projected_waiting": round(sum(next_queues.values()), 2),
                    }
                )
                child = _AStarNode(
                    priority=f_cost,
                    depth=node.depth + 1,
                    g_cost=g_cost,
                    phase_id=phase_id,
                    queues=next_queues,
                    wait_times=next_wait_times,
                    first_action=first_action,
                    path=next_path,
                )
                heapq.heappush(frontier, child)

                if child.depth == lookahead_depth and child.priority < best_terminal_cost:
                    best_terminal_cost = child.priority
                    best_terminal_path = child.path

        chosen_phase = best_terminal_path[0] if best_terminal_path else PhaseID(current_phase)
        score = -best_terminal_cost if best_terminal_cost != float("inf") else 0.0
        reason = (
            f"A* searched {lookahead_depth} steps ahead and chose {chosen_phase.name} "
            f"from the minimum projected cost path."
        )
        return SearchResult(
            chosen_phase=chosen_phase,
            score=score,
            reason=reason,
            algorithm=AlgorithmType.ASTAR,
            candidates=candidates,
        )


class BreadthFirstSearch:
    """Breadth-first exploration of phase sequences for teaching comparison."""

    def search(
        self,
        queues: dict[str, int | float],
        current_phase: PhaseID,
        phase_timer: int,
        wait_times: dict[str, int | float],
        max_depth: int = 2,
        pedestrian_requested: bool = False,
        arrival_rate: float | None = None,
    ) -> SearchResult:
        """Explore all phase sequences up to a fixed depth and choose the best first step."""
        projected_arrival_rate = (
            arrival_rate
            if arrival_rate is not None
            else settings.default_arrival_rate_normal
        )
        queue: deque[tuple[int, dict[str, float], dict[str, float], tuple[PhaseID, ...]]] = deque(
            [
                (
                    0,
                    {key: float(value) for key, value in queues.items()},
                    {key: float(value) for key, value in wait_times.items()},
                    (),
                )
            ]
        )
        candidates: list[dict] = []
        best_path: tuple[PhaseID, ...] = ()
        best_terminal_waiting = float("inf")

        while queue:
            depth, current_queues, current_wait_times, path = queue.popleft()
            if depth >= max_depth:
                total_waiting = sum(current_queues.values())
                candidates.append(
                    {
                        "path": [phase.name for phase in path],
                        "depth": depth,
                        "terminal_waiting": round(total_waiting, 2),
                    }
                )
                if total_waiting < best_terminal_waiting and path:
                    best_terminal_waiting = total_waiting
                    best_path = path
                continue

            for phase_id in _candidate_phases(pedestrian_requested):
                next_queues, next_wait_times, _ = _project_state(
                    current_queues,
                    current_wait_times,
                    phase_id,
                    projected_arrival_rate,
                )
                queue.append((depth + 1, next_queues, next_wait_times, path + (phase_id,)))

        chosen_phase = best_path[0] if best_path else PhaseID(current_phase)
        score = -best_terminal_waiting if best_terminal_waiting != float("inf") else 0.0
        reason = (
            f"BFS explored all sequences up to depth {max_depth} and picked {chosen_phase.name} "
            f"from the sequence with the lowest projected terminal queue."
        )
        return SearchResult(
            chosen_phase=chosen_phase,
            score=score,
            reason=reason,
            algorithm=AlgorithmType.BFS,
            candidates=candidates,
        )


def get_search_algorithm(
    algorithm_type: AlgorithmType,
) -> GreedyBestFirstSearch | AStarSearch | BreadthFirstSearch:
    """Return the search implementation matching the selected algorithm enum."""
    if algorithm_type == AlgorithmType.ASTAR:
        return AStarSearch()
    if algorithm_type == AlgorithmType.BFS:
        return BreadthFirstSearch()
    return GreedyBestFirstSearch()
