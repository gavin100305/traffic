"""Unit tests for the rule-based expert system."""

from app.core.config import settings
from app.models.enums import PhaseID, RuleType, TrafficMode


def test_emergency_override_fires_immediately(sample_state, rule_engine) -> None:
    """Emergency requests should trigger an immediate override."""
    sample_state.emergency_direction = "N"
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.override_phase == PhaseID.NS_GREEN
    assert decision.rule_triggered == RuleType.EMERGENCY_OVERRIDE


def test_emergency_override_supersedes_min_green_time(sample_state, rule_engine) -> None:
    """Emergency overrides should beat the min-green rule."""
    sample_state.phase_timer = 1
    sample_state.emergency_direction = "E"
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.rule_triggered == RuleType.EMERGENCY_OVERRIDE
    assert decision.override_phase == PhaseID.EW_GREEN


def test_min_green_time_prevents_switch_at_5s(sample_state, rule_engine) -> None:
    """Min green should hold the phase before the configured threshold."""
    sample_state.phase_timer = 5
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.rule_triggered == RuleType.MIN_GREEN_TIME
    assert decision.override_phase == sample_state.current_phase


def test_min_green_time_allows_switch_at_10s(sample_state, rule_engine) -> None:
    """Min green should no longer block once the timer exceeds the threshold."""
    sample_state.phase_timer = 10
    decision = rule_engine.evaluate(sample_state)
    assert decision is None


def test_pedestrian_request_triggers_pedestrian_phase(sample_state, rule_engine) -> None:
    """Pedestrian requests should trigger a pedestrian phase after min green."""
    sample_state.phase_timer = settings.min_green_time_seconds
    sample_state.pedestrian_requested = True
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.override_phase == PhaseID.PEDESTRIAN
    assert decision.rule_triggered == RuleType.PEDESTRIAN_REQUEST


def test_critical_queue_triggers_at_75_percent(sample_state, rule_engine) -> None:
    """A lane at the critical queue threshold should be served."""
    sample_state.phase_timer = settings.min_green_time_seconds
    sample_state.queues["W"] = 15
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.override_phase == PhaseID.EW_GREEN
    assert decision.rule_triggered == RuleType.CRITICAL_QUEUE


def test_starvation_prevention_after_90s_red(sample_state, rule_engine) -> None:
    """A starved lane should be forced green after exceeding max red time."""
    sample_state.phase_timer = settings.min_green_time_seconds
    sample_state.red_timers["E"] = settings.max_red_time_seconds
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.override_phase == PhaseID.EW_GREEN
    assert decision.rule_triggered == RuleType.STARVATION_PREVENTION


def test_no_rule_fires_returns_none(sample_state, rule_engine) -> None:
    """If no rule conditions match, the engine should defer to AI search."""
    sample_state.phase_timer = settings.min_green_time_seconds
    decision = rule_engine.evaluate(sample_state)
    assert decision is None


def test_rules_fire_in_priority_order(sample_state, rule_engine) -> None:
    """Emergency overrides should win when multiple rules could apply."""
    sample_state.phase_timer = 1
    sample_state.mode = TrafficMode.NIGHT
    sample_state.emergency_direction = "S"
    sample_state.pedestrian_requested = True
    decision = rule_engine.evaluate(sample_state)
    assert decision is not None
    assert decision.rule_triggered == RuleType.EMERGENCY_OVERRIDE
