"""Custom exception types for traffic simulation workflows."""


class SmartTrafficError(Exception):
    """Base exception for the smart traffic backend."""


class SimulationStateError(SmartTrafficError):
    """Raised when a simulation control action is invalid for the current state."""


class ControlActionError(SmartTrafficError):
    """Raised when an external control request cannot be applied."""
