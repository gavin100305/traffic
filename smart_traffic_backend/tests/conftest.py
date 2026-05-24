"""Shared pytest fixtures for the smart traffic backend."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.engine.rule_engine import RuleEngine
from app.engine.search import AStarSearch, GreedyBestFirstSearch
from app.engine.state import IntersectionState
from main import app


@pytest_asyncio.fixture
async def async_client() -> AsyncClient:
    """Provide an async HTTP client bound to the FastAPI app."""
    await app.router.startup()
    app.state.intersection_state.reset()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client
    await app.router.shutdown()


@pytest.fixture
def sample_state() -> IntersectionState:
    """Return a clean intersection state with predictable values."""
    state = IntersectionState()
    state.reset()
    return state


@pytest.fixture
def rule_engine() -> RuleEngine:
    """Return a rule engine instance for unit tests."""
    return RuleEngine()


@pytest.fixture
def greedy_search() -> GreedyBestFirstSearch:
    """Return a greedy search instance for unit tests."""
    return GreedyBestFirstSearch()


@pytest.fixture
def astar_search() -> AStarSearch:
    """Return an A* search instance for unit tests."""
    return AStarSearch()
