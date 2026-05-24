"""Business logic helpers that orchestrate simulation controls."""

from app.core.exceptions import ControlActionError, SimulationStateError
from app.engine.simulator import SimulationEngine
from app.engine.state import IntersectionState
from app.models.enums import AlgorithmType, PhaseID, SimulationStatus, TrafficMode
from app.models.intersection import IntersectionStateSnapshot, LaneState


class SimulationService:
    """Coordinate high-level simulation control operations."""

    def __init__(self, engine: SimulationEngine, state: IntersectionState) -> None:
        """Create the service with shared engine and state references."""
        self.engine = engine
        self.state = state

    async def start_simulation(
        self,
        mode: TrafficMode,
        algorithm: AlgorithmType,
    ) -> IntersectionStateSnapshot:
        """Start the simulation with the provided traffic mode and algorithm."""
        if self.state.status == SimulationStatus.RUNNING:
            raise SimulationStateError("Simulation is already running.")

        await self.engine.set_mode(TrafficMode(mode))
        await self.engine.set_algorithm(AlgorithmType(algorithm))
        await self.engine.start()
        return self.state.to_snapshot()

    async def stop_simulation(self) -> IntersectionStateSnapshot:
        """Stop the simulation and return the final snapshot."""
        await self.engine.stop()
        self.state.update_stats()
        self.state.record_snapshot()
        return self.state.to_snapshot()

    async def pause_simulation(self) -> IntersectionStateSnapshot:
        """Pause the running simulation."""
        if self.state.status != SimulationStatus.RUNNING:
            raise SimulationStateError("Simulation must be running before it can be paused.")
        await self.engine.pause()
        return self.state.to_snapshot()

    async def resume_simulation(self) -> IntersectionStateSnapshot:
        """Resume a paused simulation."""
        if self.state.status != SimulationStatus.PAUSED:
            raise SimulationStateError("Simulation must be paused before it can be resumed.")
        await self.engine.resume()
        return self.state.to_snapshot()

    async def reset_simulation(self) -> IntersectionStateSnapshot:
        """Stop and fully reset the simulation state."""
        if self.state.status != SimulationStatus.STOPPED:
            await self.engine.stop()
        self.state.reset()
        return self.state.to_snapshot()

    async def add_vehicles(self, direction: str, count: int) -> LaneState:
        """Add vehicles to a specific lane and return the updated lane state."""
        if count < 1 or count > 10:
            raise ControlActionError("Vehicle count must be between 1 and 10.")
        await self.engine.add_vehicles(direction, count)
        snapshot = self.state.to_snapshot()
        return snapshot.lanes[direction]

    async def trigger_emergency(self, direction: str) -> IntersectionStateSnapshot:
        """Raise an emergency flag for the selected lane."""
        await self.engine.trigger_emergency(direction)
        return self.state.to_snapshot()

    async def clear_emergency(self) -> IntersectionStateSnapshot:
        """Clear any active emergency override."""
        await self.engine.clear_emergency()
        return self.state.to_snapshot()

    async def request_pedestrian_crossing(self) -> IntersectionStateSnapshot:
        """Request a pedestrian crossing phase."""
        await self.engine.request_pedestrian()
        return self.state.to_snapshot()

    async def override_phase(self, phase_id: PhaseID, reason: str) -> IntersectionStateSnapshot:
        """Force a phase override with a user-provided reason."""
        await self.engine.override_phase(PhaseID(phase_id), reason)
        return self.state.to_snapshot()

    async def set_mode(self, mode: TrafficMode) -> IntersectionStateSnapshot:
        """Update the traffic demand mode during a run."""
        await self.engine.set_mode(TrafficMode(mode))
        return self.state.to_snapshot()

    async def set_algorithm(self, algorithm: AlgorithmType) -> IntersectionStateSnapshot:
        """Update the AI decision algorithm during a run."""
        await self.engine.set_algorithm(AlgorithmType(algorithm))
        return self.state.to_snapshot()
