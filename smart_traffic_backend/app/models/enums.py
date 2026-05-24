"""Enum definitions for the smart traffic domain."""

from enum import Enum


class Direction(str, Enum):
    """Cardinal directions for the four-way intersection."""

    NORTH = "N"
    SOUTH = "S"
    EAST = "E"
    WEST = "W"


class PhaseID(int, Enum):
    """Traffic phase identifiers."""

    NS_GREEN = 0
    EW_GREEN = 1
    NS_LEFT = 2
    PEDESTRIAN = 3


class TrafficMode(str, Enum):
    """Traffic demand modes."""

    NORMAL = "normal"
    RUSH_HOUR = "rush"
    NIGHT = "night"


class RuleType(str, Enum):
    """Available rule-engine override types."""

    MIN_GREEN_TIME = "min_green_time"
    MAX_RED_TIME = "max_red_time"
    EMERGENCY_OVERRIDE = "emergency_override"
    PEDESTRIAN_REQUEST = "pedestrian_request"
    CRITICAL_QUEUE = "critical_queue"
    STARVATION_PREVENTION = "starvation_prevention"


class SimulationStatus(str, Enum):
    """Simulation lifecycle states."""

    STOPPED = "stopped"
    RUNNING = "running"
    PAUSED = "paused"


class AlgorithmType(str, Enum):
    """Supported signal-selection algorithms."""

    GREEDY = "greedy"
    ASTAR = "astar"
    BFS = "bfs"
    FIXED_TIMER = "fixed_timer"
