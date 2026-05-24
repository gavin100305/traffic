"""API dependencies and shared helpers."""

from typing import TYPE_CHECKING

from fastapi import Request

if TYPE_CHECKING:
    from app.engine.simulator import SimulationEngine
    from app.engine.state import IntersectionState
    from app.services.analytics_service import AnalyticsService
    from app.services.simulation_service import SimulationService


def get_engine(request: Request) -> "SimulationEngine":
    """Return the shared simulation engine instance from app state."""
    return request.app.state.engine


def get_state(request: Request) -> "IntersectionState":
    """Return the shared mutable intersection state from app state."""
    return request.app.state.intersection_state


def get_simulation_service(request: Request) -> "SimulationService":
    """Return the business service that coordinates simulation controls."""
    return request.app.state.simulation_service


def get_analytics_service(request: Request) -> "AnalyticsService":
    """Return the analytics service used by reporting routes."""
    return request.app.state.analytics_service
