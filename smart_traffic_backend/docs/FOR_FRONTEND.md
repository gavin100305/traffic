# Smart Traffic Backend - Complete API Documentation for Frontend Development

This document provides comprehensive documentation of the Smart Traffic Signal Optimization Backend for building a React/Vue/Angular frontend. All data structures, endpoints, and behaviors are documented to enable full frontend integration.

---

## 1. Project Structure

```
smart_traffic_backend/
├── main.py                          # FastAPI application entry point
├── app/
│   ├── api/
│   │   ├── __init__.py            # Dependency injection helpers
│   │   ├── websocket.py           # WebSocket endpoint and ConnectionManager
│   │   └── routes/
│   │       ├── __init__.py
│   │       ├── analytics.py       # Analytics reporting endpoints
│   │       ├── control.py        # Manual control endpoints
│   │       ├── health.py          # Health check endpoints
│   │       ├── intersection.py   # Intersection state inspection
│   │       └── simulation.py     # Simulation control endpoints
│   ├── core/
│   │   ├── config.py             # Settings (Pydantic BaseSettings)
│   │   ├── exceptions.py        # Custom exception classes
│   │   ├── logging_config.py    # Logging setup
│   │   └── __init__.py
│   ├── engine/
│   │   ├── heuristic.py         # Phase scoring heuristics
│   │   ├── rule_engine.py      # Rule-based expert system
│   │   ├── search.py          # AI search algorithms (Greedy, A*, BFS)
│   │   ├── simulator.py       # Simulation tick engine
│   │   ├── state.py          # IntersectionState container
│   │   └── __init__.py
│   ├── models/
│   │   ├── enums.py           # Domain enums
│   │   ├── intersection.py     # Pydantic schemas
│   │   └── __init__.py
│   └── services/
│       ├── analytics_service.py # Analytics computation
│       ├── simulation_service.py # High-level simulation control
│       └── __init__.py
├── .env                           # Environment configuration
├── .env.example                  # Environment template
├── requirements.txt              # Python dependencies
└── README.md                    # Project documentation
```

---

## 2. API Endpoints

### 2.1 Base Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Returns API metadata (name, version, docs_url, status) |
| GET | `/health` | Health check with uptime and simulation_status |
| GET | `/health/ping` | Simple ping/pong |

### 2.2 Simulation Endpoints (Prefix: `/simulation`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/simulation/start` | Start the simulation |
| POST | `/simulation/stop` | Stop the simulation, return final stats |
| POST | `/simulation/pause` | Pause the simulation loop |
| POST | `/simulation/resume` | Resume a paused simulation |
| POST | `/simulation/reset` | Stop and reset all state |
| GET | `/simulation/status` | Get current simulation snapshot |
| PUT | `/simulation/mode` | Change traffic mode |
| PUT | `/simulation/algorithm` | Change AI algorithm |

### 2.3 Intersection Endpoints (Prefix: `/intersection`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/intersection/state` | Full intersection snapshot |
| GET | `/intersection/lanes` | Per-lane state dictionary |
| GET | `/intersection/phases` | Static phase definitions |
| GET | `/intersection/queues` | Queue lengths only |

### 2.4 Control Endpoints (Prefix: `/control`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/control/vehicles` | Add vehicles to a lane |
| POST | `/control/emergency` | Set emergency override |
| DELETE | `/control/emergency` | Clear emergency flag |
| POST | `/control/pedestrian` | Queue pedestrian crossing |
| POST | `/control/phase-override` | Force a traffic phase |
| PUT | `/control/mode` | Update traffic mode |

### 2.5 Analytics Endpoints (Prefix: `/analytics`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/analytics/stats` | Full simulation statistics |
| GET | `/analytics/comparison` | AI vs fixed-timer comparison |
| GET | `/analytics/history` | Last 50 simulation snapshots |
| GET | `/analytics/phase-distribution` | Ticks per phase |
| GET | `/analytics/lane-stats` | Per-lane metrics |

### 2.6 WebSocket Endpoint

| Method | Endpoint | Description |
|--------|----------|-------------|
| WS | `/ws` | Real-time state streaming and control |

---

## 3. Database Models

This backend uses **in-memory state** (no database). The state is maintained in `IntersectionState` and persisted in a circular buffer (last 50 snapshots).

### 3.1 Core Enums (app/models/enums.py)

```python
# Direction - Cardinal directions for the four-way intersection
Direction:
  - NORTH = "N"
  - SOUTH = "S"
  - EAST = "E"
  - WEST = "W"

# PhaseID - Traffic signal phases
PhaseID:
  - NS_GREEN = 0    # North-South Through
  - EW_GREEN = 1    # East-West Through
  - NS_LEFT = 2      # North-South Protected Left
  - PEDESTRIAN = 3   # Pedestrian Crossing

# TrafficMode - Traffic demand levels
TrafficMode:
  - NORMAL = "normal"
  - RUSH_HOUR = "rush"
  - NIGHT = "night"

# RuleType - Rule engine override types
RuleType:
  - MIN_GREEN_TIME = "min_green_time"
  - MAX_RED_TIME = "max_red_time"
  - EMERGENCY_OVERRIDE = "emergency_override"
  - PEDESTRIAN_REQUEST = "pedestrian_request"
  - CRITICAL_QUEUE = "critical_queue"
  - STARVATION_PREVENTION = "starvation_prevention"

# SimulationStatus - Lifecycle states
SimulationStatus:
  - STOPPED = "stopped"
  - RUNNING = "running"
  - PAUSED = "paused"

# AlgorithmType - Signal selection algorithms
AlgorithmType:
  - GREEDY = "greedy"
  - ASTAR = "astar"
  - BFS = "bfs"
  - FIXED_TIMER = "fixed_timer"
```

### 3.2 State Models (app/models/intersection.py)

```python
# PhaseDefinition - Static configuration for a traffic phase
PhaseDefinition:
  - phase_id: PhaseID
  - name: str
  - green_directions: list[Direction]
  - min_duration_seconds: int
  - max_duration_seconds: int
  - description: str

# LaneState - Real-time state for a single directional lane
LaneState:
  - direction: Direction
  - queue_length: int (0 to MAX_QUEUE_SIZE)
  - total_vehicles_arrived: int
  - total_vehicles_cleared: int
  - current_wait_time_seconds: float
  - is_green: bool
  - is_emergency: bool

# IntersectionStateSnapshot - Full state snapshot
IntersectionStateSnapshot:
  - tick: int
  - timestamp: float
  - current_phase: PhaseID
  - current_phase_name: str
  - phase_duration_seconds: int
  - lanes: dict[str, LaneState]  # keys: "N", "S", "E", "W"
  - total_vehicles_waiting: int
  - mode: TrafficMode
  - status: SimulationStatus
  - emergency_direction: str | None
  - pedestrian_requested: bool
  - ai_decision_reason: str
  - rule_triggered: RuleType | None
  - algorithm: AlgorithmType

# SimulationStats - Aggregate statistics
SimulationStats:
  - total_ticks: int
  - total_vehicles_arrived: int
  - total_vehicles_cleared: int
  - average_queue_length: float
  - average_wait_time_seconds: float
  - peak_queue_length: int
  - phase_switch_count: int
  - emergency_overrides: int
  - pedestrian_phases: int
  - ai_throughput: int
  - fixed_timer_throughput: int
  - efficiency_gain_percent: float
```

---

## 4. Request/Response Schemas

### 4.1 Request Schemas

```python
# StartSimulationRequest - POST /simulation/start
{
  "mode": "normal" | "rush" | "night",   # TrafficMode enum value
  "algorithm": "greedy" | "astar" | "bfs"  # AlgorithmType enum value
}

# AddVehiclesRequest - POST /control/vehicles
{
  "direction": "N" | "S" | "E" | "W",   # Direction enum value
  "count": 1 to 10                       # Number of vehicles
}

# EmergencyRequest - POST /control/emergency
{
  "direction": "N" | "S" | "E" | "W"     # Direction for emergency
}

# PhaseOverrideRequest - POST /control/phase-override
{
  "phase_id": 0 | 1 | 2 | 3,            # PhaseID enum value
  "reason": "string (1-200 chars)"         # Reason for override
}

# ModeUpdateRequest - PUT /simulation/mode or PUT /control/mode
{
  "mode": "normal" | "rush" | "night"    # TrafficMode enum value
}

# AlgorithmUpdateRequest - PUT /simulation/algorithm
{
  "algorithm": "greedy" | "astar" | "bfs"  # AlgorithmType enum value
}

# (No body required for these endpoints)
# POST /simulation/stop
# POST /simulation/pause
# POST /simulation/resume
# POST /simulation/reset
# DELETE /control/emergency
# POST /control/pedestrian
```

### 4.2 Response Schemas

```python
# SimulationResponse - Generic control response envelope
{
  "success": boolean,
  "message": string,
  "data": object | null
}

# Example: POST /simulation/start response
{
  "success": true,
  "message": "Simulation started.",
  "data": {
    "tick": 0,
    "timestamp": 1699999999.123,
    "current_phase": 0,
    "current_phase_name": "North-South Through",
    "phase_duration_seconds": 0,
    "lanes": {
      "N": { "direction": "N", "queue_length": 0, "total_vehicles_arrived": 0, ... },
      "S": { ... },
      "E": { ... },
      "W": { ... }
    },
    "total_vehicles_waiting": 0,
    "mode": "normal",
    "status": "running",
    "emergency_direction": null,
    "pedestrian_requested": false,
    "ai_decision_reason": "Simulation started.",
    "rule_triggered": null,
    "algorithm": "greedy"
  }
}

# GET /intersection/phases response
[
  {
    "phase_id": 0,
    "name": "North-South Through",
    "green_directions": ["N", "S"],
    "min_duration_seconds": 8,
    "max_duration_seconds": 45,
    "description": "North and South traffic move while East and West hold red."
  },
  ...
]

# GET /intersection/queues response
{ "N": 3, "S": 2, "E": 4, "W": 1 }

# GET /analytics/stats response (SimulationStats)
{
  "total_ticks": 150,
  "total_vehicles_arrived": 320,
  "total_vehicles_cleared": 280,
  "average_queue_length": 4.5,
  "average_wait_time_seconds": 12.3,
  "peak_queue_length": 18,
  "phase_switch_count": 22,
  "emergency_overrides": 0,
  "pedestrian_phases": 3,
  "ai_throughput": 280,
  "fixed_timer_throughput": 245,
  "efficiency_gain_percent": 14.3
}

# GET /analytics/comparison response
{
  "ai_vehicles_cleared": 280,
  "fixed_timer_vehicles_cleared": 245,
  "ai_average_wait": 12.3,
  "fixed_timer_average_wait": 15.8,
  "efficiency_gain_percent": 14.3,
  "total_ticks": 150,
  "phase_switches": 22,
  "rule_overrides": 5
}

# GET /analytics/history response
# Returns list of last 50 IntersectionStateSnapshot objects

# GET /analytics/phase-distribution response
{
  "North-South Through": 45,
  "East-West Through": 42,
  "North-South Protected Left": 8,
  "Pedestrian Crossing": 3
}

# GET /analytics/lane-stats response
{
  "N": { "total_arrived": 85, "total_cleared": 72, "avg_wait": 11.5, "current_queue": 5 },
  "S": { "total_arrived": 80, "total_cleared": 68, "avg_wait": 12.1, "current_queue": 4 },
  "E": { ... },
  "W": { ... }
}

# GET /health response (HealthResponse)
{
  "status": "ok",
  "version": "1.0.0",
  "uptime_seconds": 3600.5,
  "simulation_status": "running"
}

# GET /health/ping response
{ "ping": "pong" }
```

---

## 5. Configuration

### 5.1 Environment Variables (.env)

| Variable | Type | Default | Description |
|----------|------|--------|-------------|
| APP_NAME | string | "SmartTrafficOptimizer" | Application name |
| APP_VERSION | string | "1.0.0" | Application version |
| DEBUG | boolean | true | Enable debug mode |
| HOST | string | "0.0.0.0" | Server bind host |
| PORT | int | 8000 | Server port |
| SIMULATION_TICK_INTERVAL_MS | int | 1000 | Tick interval in milliseconds |
| MAX_QUEUE_SIZE | int | 20 | Maximum vehicles per lane |
| MIN_GREEN_TIME_SECONDS | int | 8 | Minimum green phase duration |
| MAX_RED_TIME_SECONDS | int | 90 | Maximum red wait before starvation |
| DEFAULT_ARRIVAL_RATE_NORMAL | float | 0.35 | Arrival probability (normal mode) |
| DEFAULT_ARRIVAL_RATE_RUSH | float | 0.65 | Arrival probability (rush hour) |
| DEFAULT_ARRIVAL_RATE_NIGHT | float | 0.15 | Arrival probability (night) |
| MAX_VEHICLES_PER_ARRIVAL | int | 3 | Max new vehicles per tick per lane |
| VEHICLES_CLEARED_PER_GREEN_TICK | int | 2 | Vehicles cleared per green tick |
| LOG_LEVEL | string | "DEBUG" | Logging level |
| CORS_ORIGINS | JSON array | `["http://localhost:3000","http://localhost:5173","http://127.0.0.1:5173"]` | Allowed CORS origins |

### 5.2 Phase Definitions (Static)

```python
PhaseID.NS_GREEN:
  name: "North-South Through"
  green_directions: [NORTH, SOUTH]
  min_duration_seconds: 8
  max_duration_seconds: 45

PhaseID.EW_GREEN:
  name: "East-West Through"
  green_directions: [EAST, WEST]
  min_duration_seconds: 8
  max_duration_seconds: 45

PhaseID.NS_LEFT:
  name: "North-South Protected Left"
  green_directions: [NORTH, SOUTH]
  min_duration_seconds: 8
  max_duration_seconds: 20

PhaseID.PEDESTRIAN:
  name: "Pedestrian Crossing"
  green_directions: []
  min_duration_seconds: 8
  max_duration_seconds: 25
```

---

## 6. Features

### 6.1 Simulation Engine

- **Tick-based simulation**: Advances one step every 1 second (configurable)
- **Probabilistic vehicle arrivals**: Bernoulli trials per lane based on traffic mode
- **Queue management**: Track vehicle queues per direction
- **Vehicle clearance**: Clear vehicles from green lanes each tick

### 6.2 AI Decision Algorithms

- **Greedy Best-First Search**: Choose best immediate phase based on combined heuristic
- **A* Search**: Lookahead planning with priority queue
- **BFS**: Breadth-first exploration for teaching comparison
- **Fixed Timer (baseline)**: Simulate fixed 15-tick cycle for comparison

### 6.3 Rule Engine Overrides

The rule engine runs BEFORE AI and can override AI decisions:

1. **Emergency Override**: Immediate green for emergency lane
2. **Minimum Green Time**: Hold phase until minimum duration met
3. **Pedestrian Request**: Switch to pedestrian phase
4. **Critical Queue**: Serve lane with 75%+ queue (15+ vehicles)
5. **Starvation Prevention**: Force green for lanes red > 90 seconds
6. **Night Mode Extension**: Extend phase to 30 seconds minimum

### 6.4 Traffic Modes

- **Normal**: 35% arrival rate per tick (~21 vehicles/minute/lane)
- **Rush Hour**: 65% arrival rate per tick (~39 vehicles/minute/lane)
- **Night**: 15% arrival rate per tick (~9 vehicles/minute/lane)

### 6.5 Analytics

- Aggregate simulation statistics
- AI vs fixed-timer comparison
- Per-lane metrics
- Phase distribution
- Tick-by-tick history (last 50 snapshots)

---

## 7. Frontend Requirements

### 7.1 Data Needed for Display

#### Dashboard View
- Current phase (name, green directions)
- Four lane states (queue length, is_green, wait time, is_emergency)
- Total vehicles waiting
- Simulation status (running/paused/stopped)
- Current mode and algorithm
- AI decision reason
- Rule triggered (if any)

#### Controls
- Start/Stop/Pause/Resume/Reset buttons
- Mode selector (dropdown)
- Algorithm selector (dropdown)
- Add vehicles input (direction + count)
- Emergency trigger (direction)
- Pedestrian crossing button
- Phase override selector

#### Analytics Panel
- Total ticks, vehicles arrived, vehicles cleared
- Average queue length
- Average wait time
- Peak queue length
- Phase switch count
- AI throughput vs fixed-timer throughput
- Efficiency gain percentage
- Phase distribution pie/bar chart
- Per-lane statistics

#### Real-time Updates
- WebSocket connection for live state streaming
- Manual refresh fallback (polling /intersection/state)

### 7.2 User Actions

1. Start simulation with mode + algorithm
2. Stop simulation (get final stats)
3. Pause/Resume simulation
4. Reset simulation
5. Change mode during run
6. Change algorithm during run
7. Add vehicles to lane manually
8. Trigger emergency for direction
9. Clear emergency
10. Request pedestrian crossing
11. Override phase manually
12. Update mode from control panel

### 7.3 Frontend State Management Recommendations

```typescript
// Suggested frontend state shape
interface AppState {
  // Connection
  wsConnected: boolean;
  
  // Simulation
  status: 'stopped' | 'running' | 'paused';
  mode: 'normal' | 'rush' | 'night';
  algorithm: 'greedy' | 'astar' | 'bfs';
  
  // Intersection
  tick: number;
  currentPhase: Phase;
  phaseDuration: number;
  lanes: Record<Direction, LaneState>;
  totalWaiting: number;
  emergencyDirection: Direction | null;
  pedestrianRequested: boolean;
  aiDecisionReason: string;
  ruleTriggered: RuleType | null;
  
  // Stats (populated after stop)
  stats: SimulationStats | null;
}
```

### 7.4 Sample Frontend API Calls

```javascript
// Start simulation
await fetch('/simulation/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ mode: 'normal', algorithm: 'greedy' })
});

// Poll for status
setInterval(async () => {
  const res = await fetch('/simulation/status');
  const data = await res.json();
  updateDashboard(data);
}, 1000);

// WebSocket for real-time updates
const ws = new WebSocket('ws://localhost:8000/ws');
ws.onmessage = (event) => {
  const snapshot = JSON.parse(event.data);
  updateDashboard(snapshot);
};
```

---

## 8. Real-time Features

### 8.1 WebSocket Endpoint

**Endpoint**: `GET /ws`

**Server -> Client Messages**:

After each simulation tick, the server broadcasts an `IntersectionStateSnapshot`:

```json
{
  "tick": 42,
  "timestamp": 1699999999.123,
  "current_phase": 0,
  "current_phase_name": "North-South Through",
  "phase_duration_seconds": 12,
  "lanes": {
    "N": { "direction": "N", "queue_length": 5, "total_vehicles_arrived": 15, "total_vehicles_cleared": 10, "current_wait_time_seconds": 3.0, "is_green": true, "is_emergency": false },
    "S": { ... },
    "E": { ... },
    "W": { ... }
  },
  "total_vehicles_waiting": 14,
  "mode": "normal",
  "status": "running",
  "emergency_direction": null,
  "pedestrian_requested": false,
  "ai_decision_reason": "Greedy search selected North-South Through with the strongest immediate heuristic score of 8.50.",
  "rule_triggered": null,
  "algorithm": "greedy"
}
```

On connection, the server sends the current snapshot immediately.

**Client -> Server Messages**:

```json
// Ping/pong
{ "type": "ping" }
// Server responds: { "type": "pong" }

// Add vehicles
{ "type": "add_vehicles", "direction": "N", "count": 3 }

// Emergency override
{ "type": "emergency", "direction": "E" }
```

**Connection Management**:

The server maintains a `ConnectionManager` class that:
- Accepts WebSocket connections
- Broadcasts snapshots to all connected clients after each tick
- Handles disconnections gracefully
- Exposes `get_connection_count()` for monitoring

### 8.2 Polling Endpoints

For fallback/initial load:

- `GET /simulation/status` - Full snapshot
- `GET /intersection/state` - Full snapshot
- `GET /intersection/queues` - Quick queue check
- `GET /analytics/history` - Last 50 snapshots

Recommended polling interval: 1000ms (matching SIMULATION_TICK_INTERVAL_MS)

---

## 9. Authentication

**No authentication is implemented.**

The API is open. To add authentication in production:

1. Add FastAPI users dependency:
   ```python
   from fastapi_users import FastAPIUsers
   
   fastapi_users = FastAPIUsers(get_user_manager, [auth_backend])
   ```

2. Protect routes:
   ```python
   @router.get("/simulation/status", dependencies=[Depends(current_user)])
   ```

3. Update CORS_ORIGINS to production domain in `.env`

---

## 10. Error Handling

### 10.1 Error Response Format

All errors return JSON with this envelope:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "data": null
}
```

### 10.2 HTTP Status Codes

| Status | Usage |
|--------|--------|
| 200 | Success |
| 400 | Bad request (invalid body, control action error) |
| 409 | Conflict (simulation state error) |
| 500 | Internal server error |

### 10.3 Exception Handlers (main.py)

```python
# HTTPException handler
# Returns: { "success": false, "message": <detail>, "data": null }

# SmartTrafficError handler
# Returns: { "success": false, "message": <exception>, "data": null }

# Generic Exception handler
# Returns: { "success": false, "message": "Internal server error", "data": null }
# Also logs the exception server-side
```

### 10.4 Frontend Error Handling

```javascript
try {
  const res = await fetch('/simulation/start', { ... });
  const body = await res.json();
  
  if (!body.success) {
    console.error('API error:', body.message);
    showErrorToast(body.message);
    return;
  }
  
  handleSuccess(body.data);
} catch (err) {
  console.error('Network error:', err);
  showErrorToast('Failed to connect to server');
}
```

---

## Quick Reference Card

### Frontend Checklist

- [ ] Connect to WebSocket at `/ws` for real-time updates
- [ ] Fallback: poll `/simulation/status` at 1000ms interval
- [ ] Display 4 lanes with queue counts and green indicator
- [ ] Display current phase name and countdown timer
- [ ] Show total vehicles waiting
- [ ] Display mode and algorithm selectors
- [ ] Show AI decision reason (explainability)
- [ ] Show rule triggered (if any)
- [ ] Implement Start/Stop/Pause/Resume/Reset controls
- [ ] Implement Add Vehicles input
- [ ] Implement Emergency trigger/clear
- [ ] Display analytics on stop (stats, comparison, lane stats)
- [ ] Handle errors gracefully with error toasts

### Environment Setup

```bash
# Development
cp .env.example .env
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# OpenAPI docs at http://localhost:8000/docs
# WebSocket at ws://localhost:8000/ws
```

---

*Generated from smart_traffic_backend source code. Last updated: 2024.*