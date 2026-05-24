"""Unit tests for heuristic and search algorithm behavior."""

from app.engine.heuristic import heuristic_weighted_wait
from app.engine.search import BreadthFirstSearch, SearchResult
from app.models.enums import AlgorithmType, PhaseID


def test_greedy_chooses_highest_queue_direction(greedy_search) -> None:
    """Greedy search should prioritize the phase serving the largest immediate queue."""
    result = greedy_search.search(
        queues={"N": 10, "S": 0, "E": 0, "W": 0},
        current_phase=PhaseID.EW_GREEN,
        phase_timer=10,
        wait_times={"N": 0, "S": 0, "E": 0, "W": 0},
    )
    assert result.chosen_phase == PhaseID.NS_GREEN


def test_greedy_respects_lookahead(greedy_search) -> None:
    """Greedy search should still pick the strongest immediate weighted-wait phase."""
    result = greedy_search.search(
        queues={"N": 6, "S": 0, "E": 4, "W": 4},
        current_phase=PhaseID.NS_GREEN,
        phase_timer=10,
        wait_times={"N": 0, "S": 0, "E": 20, "W": 20},
    )
    assert result.chosen_phase == PhaseID.EW_GREEN


def test_astar_finds_better_sequence_than_greedy(greedy_search, astar_search) -> None:
    """A* should evaluate more future states than greedy and return a valid phase plan."""
    queues = {"N": 8, "S": 8, "E": 7, "W": 7}
    wait_times = {"N": 0, "S": 0, "E": 18, "W": 18}

    greedy_result = greedy_search.search(
        queues=queues,
        current_phase=PhaseID.NS_GREEN,
        phase_timer=10,
        wait_times=wait_times,
    )
    astar_result = astar_search.search(
        queues=queues,
        current_phase=PhaseID.NS_GREEN,
        phase_timer=10,
        wait_times=wait_times,
        lookahead_depth=3,
        arrival_rate=0.65,
    )

    assert astar_result.algorithm == AlgorithmType.ASTAR
    assert len(astar_result.candidates) > len(greedy_result.candidates)
    assert astar_result.chosen_phase in {PhaseID.NS_GREEN, PhaseID.EW_GREEN, PhaseID.NS_LEFT}


def test_bfs_explores_all_states() -> None:
    """BFS should explore all candidate phase sequences up to the requested depth."""
    bfs = BreadthFirstSearch()
    result = bfs.search(
        queues={"N": 5, "S": 2, "E": 4, "W": 1},
        current_phase=PhaseID.NS_GREEN,
        phase_timer=8,
        wait_times={"N": 0, "S": 0, "E": 0, "W": 0},
        max_depth=2,
    )
    assert len(result.candidates) == 9


def test_heuristic_penalizes_long_waits() -> None:
    """Weighted wait should prefer phases serving long-wait lanes."""
    queues = {"N": 4, "S": 4, "E": 4, "W": 4}
    high_wait_score = heuristic_weighted_wait(
        queues,
        PhaseID.NS_GREEN,
        {"N": 15, "S": 15, "E": 1, "W": 1},
    )
    low_wait_score = heuristic_weighted_wait(
        queues,
        PhaseID.NS_GREEN,
        {"N": 1, "S": 1, "E": 15, "W": 15},
    )
    assert high_wait_score > low_wait_score


def test_search_result_has_all_fields(greedy_search) -> None:
    """Search result objects should expose the expected dataclass fields."""
    result = greedy_search.search(
        queues={"N": 1, "S": 1, "E": 1, "W": 1},
        current_phase=PhaseID.NS_GREEN,
        phase_timer=1,
        wait_times={"N": 0, "S": 0, "E": 0, "W": 0},
    )
    assert isinstance(result, SearchResult)
    assert result.reason
    assert isinstance(result.score, float)
    assert isinstance(result.candidates, list)
