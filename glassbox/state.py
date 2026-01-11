"""
Glassbox State Management

Maintains the complete state that the UI will render.
Designed for real-time updates via WebSocket.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional
from datetime import datetime
from enum import Enum
import json


class AgentStatus(Enum):
    """Visual status indicators for agents."""
    IDLE = "idle"
    THINKING = "thinking"
    DECIDING = "deciding"
    EXECUTING = "executing"
    WAITING = "waiting"
    ERROR = "error"
    COMPLETED = "completed"


class AlignmentLevel(Enum):
    """Alignment status levels."""
    ALIGNED = "aligned"         # Green
    DRIFTING = "drifting"       # Yellow
    MISALIGNED = "misaligned"   # Red
    UNKNOWN = "unknown"         # Gray


@dataclass
class AgentView:
    """
    View model for a single agent in the glassbox.
    This is what the UI renders for each agent.
    """
    id: str
    name: str
    type: str  # "clarifier", "implementer", "verifier", etc.

    # Status
    status: AgentStatus = AgentStatus.IDLE
    status_message: str = ""

    # Activity
    current_task: str = ""
    progress: float = 0.0  # 0-100

    # Thoughts (visible thinking)
    current_thought: str = ""
    thought_history: List[str] = field(default_factory=list)

    # Decisions
    last_decision: str = ""
    decision_confidence: float = 0.0

    # Actions
    last_action: str = ""
    action_result: str = ""
    action_success: bool = True

    # Alignment
    alignment_score: float = 1.0
    alignment_level: AlignmentLevel = AlignmentLevel.UNKNOWN

    # Communication
    messages_sent: int = 0
    messages_received: int = 0

    # Metrics
    uptime_seconds: float = 0
    events_processed: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "status": self.status.value,
            "status_message": self.status_message,
            "current_task": self.current_task,
            "progress": self.progress,
            "current_thought": self.current_thought,
            "thought_history": self.thought_history[-5:],
            "last_decision": self.last_decision,
            "decision_confidence": self.decision_confidence,
            "last_action": self.last_action,
            "action_result": self.action_result,
            "action_success": self.action_success,
            "alignment_score": self.alignment_score,
            "alignment_level": self.alignment_level.value,
            "messages_sent": self.messages_sent,
            "messages_received": self.messages_received,
            "uptime_seconds": self.uptime_seconds,
            "events_processed": self.events_processed
        }


@dataclass
class IntentView:
    """
    View model for an intent in the glassbox.
    Shows intent state and transformation history.
    """
    id: str
    content: str
    type: str  # "goal", "constraint", "context"

    # Source
    source: str  # "human" or agent name
    created_at: str = ""

    # State
    status: str = "active"  # "active", "evolved", "verified", "implemented"

    # Uncertainty (the four-way opacity)
    human_uncertainty: float = 0.0
    machine_uncertainty: float = 0.0

    # Transformations
    transformation_count: int = 0
    current_form: str = ""
    transformation_history: List[Dict[str, Any]] = field(default_factory=list)

    # Alignment
    verified: bool = False
    alignment_score: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "content": self.content,
            "type": self.type,
            "source": self.source,
            "created_at": self.created_at,
            "status": self.status,
            "human_uncertainty": self.human_uncertainty,
            "machine_uncertainty": self.machine_uncertainty,
            "transformation_count": self.transformation_count,
            "current_form": self.current_form,
            "transformation_history": self.transformation_history[-10:],
            "verified": self.verified,
            "alignment_score": self.alignment_score
        }


@dataclass
class EventView:
    """Simplified event view for UI display."""
    id: str
    type: str
    source: str
    message: str
    timestamp: str
    importance: str = "normal"
    icon: str = "info"  # For UI rendering

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type,
            "source": self.source,
            "message": self.message,
            "timestamp": self.timestamp,
            "importance": self.importance,
            "icon": self.icon
        }


@dataclass
class GlassboxState:
    """
    Complete state for the glassbox UI.
    This is serialized and sent to the mobile app.
    """
    # Session info
    session_id: str = ""
    session_name: str = ""
    session_phase: str = "idle"

    # Agents
    agents: Dict[str, AgentView] = field(default_factory=dict)

    # Intents
    intents: Dict[str, IntentView] = field(default_factory=dict)

    # Events (recent)
    events: List[EventView] = field(default_factory=list)

    # Overall alignment
    overall_alignment: float = 1.0
    alignment_trend: str = "stable"  # "improving", "stable", "declining"

    # Human input state
    awaiting_human_input: bool = False
    pending_validations: List[Dict[str, Any]] = field(default_factory=list)

    # System metrics
    total_events: int = 0
    events_per_second: float = 0.0
    last_update: str = ""

    # Connection state
    connected: bool = True

    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "session_name": self.session_name,
            "session_phase": self.session_phase,
            "agents": {k: v.to_dict() for k, v in self.agents.items()},
            "intents": {k: v.to_dict() for k, v in self.intents.items()},
            "events": [e.to_dict() for e in self.events[-50:]],
            "overall_alignment": self.overall_alignment,
            "alignment_trend": self.alignment_trend,
            "awaiting_human_input": self.awaiting_human_input,
            "pending_validations": self.pending_validations,
            "total_events": self.total_events,
            "events_per_second": self.events_per_second,
            "last_update": self.last_update,
            "connected": self.connected
        }

    def to_json(self) -> str:
        return json.dumps(self.to_dict())

    def add_agent(self, agent: AgentView) -> None:
        """Add or update an agent."""
        self.agents[agent.id] = agent

    def add_intent(self, intent: IntentView) -> None:
        """Add or update an intent."""
        self.intents[intent.id] = intent

    def add_event(self, event: EventView) -> None:
        """Add an event to the log."""
        self.events.append(event)
        if len(self.events) > 100:
            self.events = self.events[-100:]
        self.total_events += 1
        self.last_update = datetime.now().isoformat()

    def update_alignment(self, score: float) -> None:
        """Update overall alignment score."""
        old_score = self.overall_alignment
        self.overall_alignment = score

        if score > old_score + 0.05:
            self.alignment_trend = "improving"
        elif score < old_score - 0.05:
            self.alignment_trend = "declining"
        else:
            self.alignment_trend = "stable"

    def request_human_input(self, validation: Dict[str, Any]) -> None:
        """Mark that human input is needed."""
        self.awaiting_human_input = True
        self.pending_validations.append(validation)

    def resolve_human_input(self, validation_id: str) -> None:
        """Mark a validation as resolved."""
        self.pending_validations = [
            v for v in self.pending_validations
            if v.get("id") != validation_id
        ]
        if not self.pending_validations:
            self.awaiting_human_input = False


class GlassboxStateManager:
    """
    Manages the glassbox state and handles updates from events.
    """

    def __init__(self):
        self.state = GlassboxState()
        self._update_callbacks: List[callable] = []

    def on_update(self, callback: callable) -> None:
        """Register a callback for state updates."""
        self._update_callbacks.append(callback)

    def _notify_update(self) -> None:
        """Notify all callbacks of state change."""
        for callback in self._update_callbacks:
            try:
                callback(self.state)
            except Exception:
                pass

    def handle_agent_event(self, event_type: str, agent_id: str, payload: Dict[str, Any]) -> None:
        """Handle an agent event and update state."""
        if agent_id not in self.state.agents:
            self.state.agents[agent_id] = AgentView(
                id=agent_id,
                name=payload.get("name", agent_id),
                type=payload.get("type", "agent")
            )

        agent = self.state.agents[agent_id]

        if event_type == "agent.started":
            agent.status = AgentStatus.IDLE
            agent.status_message = "Started"
        elif event_type == "agent.thinking":
            agent.status = AgentStatus.THINKING
            agent.current_thought = payload.get("thought", "")
            agent.thought_history.append(agent.current_thought)
        elif event_type == "agent.decided":
            agent.status = AgentStatus.DECIDING
            agent.last_decision = payload.get("decision", "")
            agent.decision_confidence = payload.get("confidence", 0)
        elif event_type == "agent.executed":
            agent.status = AgentStatus.EXECUTING
            agent.last_action = payload.get("action", "")
            agent.action_result = str(payload.get("result", ""))
            agent.action_success = payload.get("success", True)
        elif event_type == "agent.completed":
            agent.status = AgentStatus.COMPLETED

        agent.events_processed += 1
        self._notify_update()

    def handle_intent_event(self, event_type: str, intent_id: str, payload: Dict[str, Any]) -> None:
        """Handle an intent event and update state."""
        if event_type == "intent.created":
            self.state.intents[intent_id] = IntentView(
                id=intent_id,
                content=payload.get("content", ""),
                type=payload.get("type", "goal"),
                source=payload.get("source", "human"),
                created_at=datetime.now().isoformat(),
                human_uncertainty=payload.get("human_uncertainty", 0.3),
                machine_uncertainty=payload.get("machine_uncertainty", 0.5)
            )
        elif intent_id in self.state.intents:
            intent = self.state.intents[intent_id]

            if event_type == "intent.transformed":
                intent.transformation_count += 1
                intent.transformation_history.append(payload)
                intent.current_form = payload.get("new_form", intent.content)
            elif event_type == "intent.verified":
                intent.verified = True
                intent.alignment_score = payload.get("score", 0)

        self._notify_update()

    def handle_alignment_event(self, event_type: str, payload: Dict[str, Any]) -> None:
        """Handle alignment events."""
        score = payload.get("score", self.state.overall_alignment)
        self.state.update_alignment(score)

        # Update agent alignment if specified
        agent_id = payload.get("agent_id")
        if agent_id and agent_id in self.state.agents:
            agent = self.state.agents[agent_id]
            agent.alignment_score = score
            if score >= 0.8:
                agent.alignment_level = AlignmentLevel.ALIGNED
            elif score >= 0.5:
                agent.alignment_level = AlignmentLevel.DRIFTING
            else:
                agent.alignment_level = AlignmentLevel.MISALIGNED

        self._notify_update()

    def get_state_snapshot(self) -> Dict[str, Any]:
        """Get current state as dictionary."""
        return self.state.to_dict()
