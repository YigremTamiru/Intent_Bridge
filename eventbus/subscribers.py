"""
Event Subscribers

Specialized subscribers for different purposes.
The GlassboxSubscriber is critical - it captures everything
for the transparency UI.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Callable
from uuid import uuid4
from datetime import datetime
from abc import ABC, abstractmethod
import json

from .bus import EventBus, Event, EventType, get_event_bus


class Subscriber(ABC):
    """Base subscriber class."""

    def __init__(self, name: str, bus: Optional[EventBus] = None):
        self.id = str(uuid4())
        self.name = name
        self.bus = bus or get_event_bus()
        self._unsubscribers: List[Callable[[], None]] = []
        self._active = False

    def activate(self) -> None:
        """Start receiving events."""
        self._active = True
        self._subscribe()

    def deactivate(self) -> None:
        """Stop receiving events."""
        self._active = False
        for unsub in self._unsubscribers:
            unsub()
        self._unsubscribers.clear()

    @abstractmethod
    def _subscribe(self) -> None:
        """Subscribe to relevant events."""
        pass

    @abstractmethod
    def handle(self, event: Event) -> None:
        """Handle an incoming event."""
        pass


class AgentSubscriber(Subscriber):
    """
    Subscriber for agent-specific events.
    Agents use this to listen for relevant communications.
    """

    def __init__(
        self,
        agent_id: str,
        agent_name: str,
        bus: Optional[EventBus] = None
    ):
        super().__init__(agent_name, bus)
        self.agent_id = agent_id

        # Events this agent cares about
        self.relevant_events: List[EventType] = [
            EventType.INTENT_CREATED,
            EventType.INTENT_TRANSFORMED,
            EventType.AGENT_TO_AGENT,
            EventType.HUMAN_TO_AGENT,
            EventType.ALIGNMENT_CHECK,
            EventType.ALIGNMENT_DRIFT
        ]

        # Inbox for messages
        self.inbox: List[Event] = []

        # Handlers for specific event types
        self._handlers: Dict[EventType, List[Callable[[Event], None]]] = {}

    def _subscribe(self) -> None:
        """Subscribe to agent-relevant events."""
        for event_type in self.relevant_events:
            unsub = self.bus.subscribe(event_type, self._filter_and_handle)
            self._unsubscribers.append(unsub)

    def _filter_and_handle(self, event: Event) -> None:
        """Filter events for this agent and handle."""
        # Check if this event is targeted at this agent
        if event.target_id and event.target_id != self.agent_id:
            return  # Not for us

        self.handle(event)

    def handle(self, event: Event) -> None:
        """Handle an incoming event."""
        # Add to inbox
        self.inbox.append(event)

        # Trim inbox
        if len(self.inbox) > 1000:
            self.inbox = self.inbox[-1000:]

        # Call specific handlers
        if event.type in self._handlers:
            for handler in self._handlers[event.type]:
                try:
                    handler(event)
                except Exception:
                    pass

    def on(self, event_type: EventType, handler: Callable[[Event], None]) -> None:
        """Register a handler for a specific event type."""
        if event_type not in self._handlers:
            self._handlers[event_type] = []
        self._handlers[event_type].append(handler)

    def get_inbox(self, limit: int = 50) -> List[Event]:
        """Get recent events from inbox."""
        return self.inbox[-limit:]

    def emit_thinking(self, thought: str, context: Dict[str, Any] = None) -> Event:
        """Emit a thinking event (visible in glassbox)."""
        return self.bus.emit(
            EventType.AGENT_THINKING,
            source_id=self.agent_id,
            source_type="agent",
            payload={
                "thought": thought,
                "context": context or {}
            }
        )

    def emit_decision(self, decision: str, rationale: str, confidence: float) -> Event:
        """Emit a decision event."""
        return self.bus.emit(
            EventType.AGENT_DECIDED,
            source_id=self.agent_id,
            source_type="agent",
            payload={
                "decision": decision,
                "rationale": rationale,
                "confidence": confidence
            },
            importance="high" if confidence < 0.5 else "normal"
        )

    def emit_execution(self, action: str, result: Any, success: bool) -> Event:
        """Emit an execution event."""
        return self.bus.emit(
            EventType.AGENT_EXECUTED,
            source_id=self.agent_id,
            source_type="agent",
            payload={
                "action": action,
                "result": result,
                "success": success
            },
            importance="critical" if not success else "normal"
        )


@dataclass
class GlassboxState:
    """Current state of the glassbox view."""
    agents: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    recent_events: List[Dict[str, Any]] = field(default_factory=list)
    active_intents: List[Dict[str, Any]] = field(default_factory=list)
    alignment_status: Dict[str, float] = field(default_factory=dict)
    current_phase: str = "idle"
    stats: Dict[str, Any] = field(default_factory=dict)


class GlassboxSubscriber(Subscriber):
    """
    The transparency subscriber.

    This captures ALL events and maintains a complete view
    of system state for the UI. Nothing is hidden.
    """

    def __init__(self, bus: Optional[EventBus] = None):
        super().__init__("glassbox", bus)

        # Complete event log
        self.event_log: List[Event] = []
        self.event_log_limit = 5000

        # Current state for UI
        self.state = GlassboxState()

        # WebSocket connections (to be filled by server)
        self.ws_connections: List[Any] = []

        # Event processors for different types
        self._processors: Dict[EventType, Callable[[Event], None]] = {
            EventType.AGENT_STARTED: self._process_agent_event,
            EventType.AGENT_THINKING: self._process_agent_event,
            EventType.AGENT_DECIDED: self._process_agent_event,
            EventType.AGENT_EXECUTED: self._process_agent_event,
            EventType.AGENT_COMPLETED: self._process_agent_event,
            EventType.INTENT_CREATED: self._process_intent_event,
            EventType.INTENT_TRANSFORMED: self._process_intent_event,
            EventType.ALIGNMENT_CHECK: self._process_alignment_event,
            EventType.ALIGNMENT_DRIFT: self._process_alignment_event,
            EventType.ALIGNMENT_VERIFIED: self._process_alignment_event,
        }

    def _subscribe(self) -> None:
        """Subscribe to ALL events."""
        unsub = self.bus.subscribe_all(self.handle)
        self._unsubscribers.append(unsub)

    def handle(self, event: Event) -> None:
        """Handle any event - log it and update state."""
        # Log event
        self.event_log.append(event)
        if len(self.event_log) > self.event_log_limit:
            self.event_log = self.event_log[-self.event_log_limit:]

        # Add to recent events for UI
        event_dict = event.to_dict()
        self.state.recent_events.append(event_dict)
        if len(self.state.recent_events) > 100:
            self.state.recent_events = self.state.recent_events[-100:]

        # Process by type
        if event.type in self._processors:
            self._processors[event.type](event)

        # Update stats
        self.state.stats["total_events"] = len(self.event_log)
        self.state.stats["last_event_time"] = event.timestamp

        # Broadcast to WebSocket connections
        self._broadcast_update(event)

    def _process_agent_event(self, event: Event) -> None:
        """Process agent-related events."""
        agent_id = event.source_id

        if agent_id not in self.state.agents:
            self.state.agents[agent_id] = {
                "id": agent_id,
                "status": "unknown",
                "last_activity": event.timestamp,
                "recent_thoughts": [],
                "recent_decisions": [],
                "recent_actions": []
            }

        agent = self.state.agents[agent_id]
        agent["last_activity"] = event.timestamp

        if event.type == EventType.AGENT_STARTED:
            agent["status"] = "active"
        elif event.type == EventType.AGENT_THINKING:
            agent["status"] = "thinking"
            agent["recent_thoughts"].append(event.payload.get("thought", ""))
            agent["recent_thoughts"] = agent["recent_thoughts"][-5:]
        elif event.type == EventType.AGENT_DECIDED:
            agent["status"] = "decided"
            agent["recent_decisions"].append({
                "decision": event.payload.get("decision"),
                "confidence": event.payload.get("confidence")
            })
            agent["recent_decisions"] = agent["recent_decisions"][-5:]
        elif event.type == EventType.AGENT_EXECUTED:
            agent["status"] = "executed"
            agent["recent_actions"].append({
                "action": event.payload.get("action"),
                "success": event.payload.get("success")
            })
            agent["recent_actions"] = agent["recent_actions"][-5:]
        elif event.type == EventType.AGENT_COMPLETED:
            agent["status"] = "idle"

    def _process_intent_event(self, event: Event) -> None:
        """Process intent-related events."""
        if event.type == EventType.INTENT_CREATED:
            self.state.active_intents.append({
                "id": event.payload.get("intent_id", event.id),
                "content": event.payload.get("content", ""),
                "created": event.timestamp,
                "status": "active"
            })
        elif event.type == EventType.INTENT_TRANSFORMED:
            # Update existing intent or add transformation record
            self.state.current_phase = "transforming"

    def _process_alignment_event(self, event: Event) -> None:
        """Process alignment-related events."""
        source = event.source_id
        score = event.payload.get("score", 0)

        self.state.alignment_status[source] = score

        if event.type == EventType.ALIGNMENT_DRIFT:
            self.state.current_phase = "drift_detected"
        elif event.type == EventType.ALIGNMENT_VERIFIED:
            self.state.current_phase = "aligned"

    def _broadcast_update(self, event: Event) -> None:
        """Broadcast update to all WebSocket connections."""
        if not event.visible_in_glassbox:
            return

        update = {
            "type": "event",
            "event": event.to_dict(),
            "state_summary": {
                "agent_count": len(self.state.agents),
                "recent_event_count": len(self.state.recent_events),
                "alignment_status": self.state.alignment_status,
                "current_phase": self.state.current_phase
            }
        }

        # This will be implemented by the WebSocket server
        for ws in self.ws_connections:
            try:
                # ws.send(json.dumps(update))
                pass
            except Exception:
                pass

    def get_state(self) -> Dict[str, Any]:
        """Get current glassbox state for UI."""
        return {
            "agents": self.state.agents,
            "recent_events": self.state.recent_events[-20:],
            "active_intents": self.state.active_intents,
            "alignment_status": self.state.alignment_status,
            "current_phase": self.state.current_phase,
            "stats": self.state.stats
        }

    def get_agent_timeline(self, agent_id: str) -> List[Dict[str, Any]]:
        """Get timeline of events for a specific agent."""
        return [
            e.to_dict() for e in self.event_log
            if e.source_id == agent_id
        ][-50:]

    def get_alignment_history(self) -> List[Dict[str, Any]]:
        """Get history of alignment events."""
        alignment_types = [
            EventType.ALIGNMENT_CHECK,
            EventType.ALIGNMENT_DRIFT,
            EventType.ALIGNMENT_VERIFIED,
            EventType.ALIGNMENT_VIOLATION
        ]
        return [
            e.to_dict() for e in self.event_log
            if e.type in alignment_types
        ]

    def export_log(self, format: str = "json") -> str:
        """Export event log."""
        if format == "json":
            return json.dumps([e.to_dict() for e in self.event_log], indent=2)
        else:
            lines = []
            for e in self.event_log:
                lines.append(f"[{e.timestamp}] {e.type.value}: {e.source_id} - {json.dumps(e.payload)}")
            return "\n".join(lines)
