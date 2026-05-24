"""FastAPI entry point for the smart traffic signal optimization backend."""

import time

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.analytics import router as analytics_router
from app.api.routes.control import router as control_router
from app.api.routes.health import router as health_router
from app.api.routes.intersection import router as intersection_router
from app.api.routes.simulation import router as simulation_router
from app.api.websocket import router as websocket_router
from app.core.config import settings
from app.core.exceptions import SmartTrafficError
from app.core.logging_config import get_logger, setup_logging
from app.engine.rule_engine import RuleEngine
from app.engine.simulator import SimulationEngine
from app.engine.state import IntersectionState
from app.services.analytics_service import AnalyticsService
from app.services.simulation_service import SimulationService


setup_logging()
logger = get_logger(__name__)

app = FastAPI(
    title=settings.app_name,
    description=(
        "Smart Traffic Signal Optimization backend using AI search algorithms and "
        "a rule-based expert system."
    ),
    version=settings.app_version,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.debug else settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simulation_router, prefix="/simulation")
app.include_router(intersection_router, prefix="/intersection")
app.include_router(control_router, prefix="/control")
app.include_router(analytics_router, prefix="/analytics")
app.include_router(health_router, prefix="/health")
app.include_router(websocket_router)


@app.on_event("startup")
async def on_startup() -> None:
    """Initialize singleton-like application state on startup."""
    setup_logging()
    intersection_state = IntersectionState()
    rule_engine = RuleEngine()
    engine = SimulationEngine(intersection_state, rule_engine)
    app.state.started_at = time.monotonic()
    app.state.intersection_state = intersection_state
    app.state.rule_engine = rule_engine
    app.state.engine = engine
    app.state.simulation_service = SimulationService(engine, intersection_state)
    app.state.analytics_service = AnalyticsService(intersection_state)
    logger.info("Application startup complete.")


@app.on_event("shutdown")
async def on_shutdown() -> None:
    """Stop the simulation loop gracefully during shutdown."""
    engine: SimulationEngine = app.state.engine
    await engine.stop()
    logger.info("Application shutdown complete.")


@app.get("/")
async def root() -> dict[str, object]:
    """Return basic API metadata."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "docs_url": "/docs",
        "status": "ok",
    }


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Return structured JSON responses for HTTP exceptions."""
    del request
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "message": str(exc.detail), "data": None},
    )


@app.exception_handler(SmartTrafficError)
async def smart_traffic_exception_handler(
    request: Request,
    exc: SmartTrafficError,
) -> JSONResponse:
    """Return structured JSON responses for domain-specific exceptions."""
    del request
    return JSONResponse(
        status_code=400,
        content={"success": False, "message": str(exc), "data": None},
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return structured JSON responses for unexpected exceptions."""
    logger.exception("Unhandled application error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal server error", "data": None},
    )
