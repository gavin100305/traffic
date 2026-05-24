# Smart Traffic Signal Optimization Backend

## 1. Project Description
This project is a FastAPI backend for a Smart Traffic Signal Optimization System. It simulates a four-way urban intersection and decides which signal phase should run next using AI search algorithms such as Greedy Best-First Search, A*, and Breadth-First Search. A rule-based expert system sits in front of the AI so hard safety and operational constraints, like emergency vehicles, pedestrian requests, minimum green time, critical queues, and starvation prevention, can override search-driven decisions.

The backend is designed for a college AI lab project, but it is structured like a production service. It exposes REST endpoints for control and analytics, streams live state snapshots over WebSocket, keeps all simulation state in memory, and includes a pytest suite for unit and integration coverage.

## 2. System Architecture Diagram (ASCII)
```text
Frontend (React)
     │
     ├─── REST API (HTTP) ──► FastAPI Routes
     │                              │
     └─── WebSocket ──────► WS Endpoint ──► ConnectionManager
                                    │
                              SimulationEngine
                              ┌─────┴──────┐
                         RuleEngine    SearchAlgorithm
                              └─────┬──────┘
                              IntersectionState
```

## 3. Setup Instructions
```bash
git clone <your-repo-url>
cd smart_traffic_backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## 4. API Reference

### Root
- `GET /`
  Returns API metadata and docs location.

### Simulation
- `POST /simulation/start`
  Request:
  ```json
  {"mode": "normal", "algorithm": "greedy"}
  ```
  Response:
  ```json
  {"success": true, "message": "Simulation started.", "data": {"status": "running"}}
  ```

- `POST /simulation/stop`
  Returns the final `SimulationStats` payload.

- `POST /simulation/pause`
  Pauses the background tick loop.

- `POST /simulation/resume`
  Resumes a paused simulation.

- `GET /simulation/status`
  Returns the current `IntersectionStateSnapshot`.

- `POST /simulation/reset`
  Stops and resets all state to defaults.

- `PUT /simulation/mode`
  Request:
  ```json
  {"mode": "rush"}
  ```

- `PUT /simulation/algorithm`
  Request:
  ```json
  {"algorithm": "astar"}
  ```

### Intersection
- `GET /intersection/state`
  Returns the full current snapshot.

- `GET /intersection/lanes`
  Returns all four `LaneState` objects.

- `GET /intersection/phases`
  Returns static phase definitions.

- `GET /intersection/queues`
  Returns queue counts only:
  ```json
  {"N": 3, "S": 2, "E": 4, "W": 1}
  ```

### Control
- `POST /control/vehicles`
  Request:
  ```json
  {"direction": "N", "count": 3}
  ```

- `POST /control/emergency`
  Request:
  ```json
  {"direction": "E"}
  ```

- `DELETE /control/emergency`
  Clears the emergency flag.

- `POST /control/pedestrian`
  Sets `pedestrian_requested = true`.

- `POST /control/phase-override`
  Request:
  ```json
  {"phase_id": 1, "reason": "Manual demo override"}
  ```

- `PUT /control/mode`
  Request:
  ```json
  {"mode": "night"}
  ```

### Analytics
- `GET /analytics/stats`
  Returns the full `SimulationStats` model.

- `GET /analytics/comparison`
  Returns AI vs fixed-timer metrics.

- `GET /analytics/history`
  Returns the last 50 snapshots.

- `GET /analytics/phase-distribution`
  Returns the number of ticks spent in each phase.

- `GET /analytics/lane-stats`
  Returns per-lane arrival, clearance, wait, and queue metrics.

### Health
- `GET /health`
  Returns uptime, version, and simulation lifecycle status.

- `GET /health/ping`
  Returns:
  ```json
  {"ping": "pong"}
  ```

### WebSocket
- `GET /ws`
  Sends the current `IntersectionStateSnapshot` immediately, then streams new snapshots after each simulation tick.

  Accepted client messages:
  ```json
  {"type": "ping"}
  {"type": "add_vehicles", "direction": "N", "count": 3}
  {"type": "emergency", "direction": "E"}
  ```

## 5. Algorithm Explanation

### Greedy Best-First Search
Greedy Best-First Search looks at the intersection as it is right now and picks the phase with the highest heuristic score. It does not simulate multiple future branches, so it is fast and easy to explain in a classroom setting.

The combined heuristic blends three signals:
```text
combined = 0.4 * queue_length_score
         + 0.4 * weighted_wait_score
         + 0.2 * throughput_score
```

The queue-length heuristic uses:
```text
score = Σ(queue[d] for d in green_lanes) - 1.5 * Σ(queue[d] for d in red_lanes)
```

### A*
A* searches several ticks into the future. For each candidate phase sequence, it tracks:

- `g(n)`: the projected accumulated delay so far, measured as vehicle-seconds of waiting.
- `h(n)`: a heuristic estimate of how promising the simulated future state is.
- `f(n) = g(n) + h(n)` in the classical idea, implemented here as a priority score that balances accumulated cost against heuristic benefit.

In plain English, A* asks: "If we choose this phase now, and keep making smart choices for the next few steps, which first action leads to the best overall future?"

### Why A* Is Better but Slower
A* is better because it reasons about downstream effects instead of only the immediate queue picture. That usually means better long-term throughput and lower total waiting time. It is slower because it explores more simulated states and uses a priority queue with lookahead depth, while Greedy evaluates only the current choices once.

### Rule Engine
The Rule Engine runs before the AI search and can override it. The rules are:

1. Emergency Vehicle Override
2. Minimum Green Time
3. Pedestrian Request
4. Critical Queue
5. Starvation Prevention
6. Night Mode Minimum Cycle

This demonstrates a classic expert system: deterministic knowledge-based rules guard the system, while AI search handles the optimization problem when no hard override is needed.

## 6. How to Run Tests
```bash
pytest tests/ -v
pytest tests/test_search.py -v
pytest tests/test_rule_engine.py -v
```

## 7. WebSocket Usage Example (JavaScript)
```javascript
const socket = new WebSocket("ws://localhost:8000/ws");

socket.onopen = () => {
  socket.send(JSON.stringify({ type: "ping" }));
};

socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log("WS message:", message);
};

socket.onerror = (error) => {
  console.error("WebSocket error:", error);
};

socket.onclose = () => {
  console.log("WebSocket disconnected");
};
```

## 8. Dataset / Simulation Parameters
The system uses synthetic simulation data instead of a database or CSV dataset. Each tick represents one second of time at the intersection. Vehicle arrivals are modeled probabilistically to approximate a Poisson-style urban arrival process.

- Normal mode: 35% chance of arrival per tick, approximately 21 vehicles per minute per lane.
- Rush hour mode: 65% chance of arrival per tick, approximately 39 vehicles per minute per lane.
- Night mode: 15% chance of arrival per tick, approximately 9 vehicles per minute per lane.

These values are intended to mimic realistic urban flow patterns at a classroom-demo level and are consistent with the kind of aggregate traffic observations reported in systems such as the US Highway Performance Monitoring System (HPMS).
