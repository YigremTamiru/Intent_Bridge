"""
Event Bus Core

The nerve system of the Intent Bridge.
All agents communicate through this bus.
All events are visible - no hidden operations.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Callable, Set
from enum import Enum
from uuid import uuid4
from datetime import datetime
import asyncio
import json
from collections import defaultdict


class EventType(Enum):
    """Types of events in the system."""
    # Intent events
    INTENT_CREATED = "intent.created"
    INTENT_TRANSFORMED = "intent.transformed"
    INTENT_CLARIFIED = "intent.clarified"
    INTENT_VERIFIED = "intent.verified"

    # Agent events
    AGENT_STARTED = "agent.started"
    AGENT_THINKING = "agent.thinking"
    AGENT_DECIDED = "agent.decided"
    AGENT_EXECUTED = "agent.executed"
    AGENT_COMPLETED = "agent.completed"
    AGENT_ERROR = "agent.error"

    # Communication events
    AGENT_TO_AGENT = "comm.agent_to_agent"
    AGENT_TO_HUMAN = "comm.agent_to_human"
    HUMAN_TO_AGENT = "comm.human_to_agent"

    # Alignment events
    ALIGNMENT_CHECK = "alignment.check"
    ALIGNMENT_DRIFT = "alignment.drift"
    ALIGNMENT_VERIFIED = "alignment.verified"
    ALIGNMENT_VIOLATION = "alignment.violation"

    # Trace events
    TRACE_POINT = "trace.point"
    TRACE_LOSS = "trace.loss"
    TRACE_PRESERVED = "trace.preserved"

    # System events
    SYSTEM_STATUS = "system.status"
    GLASSBOX_UPDATE = "glassbox.update"


@dataclass
class Event:
    """
    A single event in the system.
    Immutable record of something that happened.
    """
    id: str = field(default_factory=lambda: str(uuid4()))
    type: EventType = EventType.SYSTEM_STATUS
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())

    # Source and target
    source_id: str = ""           # Who emitted this event
    source_type: str = ""         # "agent", "human", "system"
    target_id: Optional[str] = None  # Specific target (None = broadcast)

    # Payload
    payload: Dict[str, Any] = field(default_factory=dict)

    # Trace information
    correlation_id: Optional[str] = None  # Links related events
    causation_id: Optional[str] = None    # What caused this event

    # Visibility
    visible_in_glassbox: bool = True  # Show in UI
    importance: str = "normal"        # "low", "normal", "high", "critical"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type.value,
            "timestamp": self.timestamp,
            "source_id": self.source_id,
            "source_type": self.source_type,
            "target_id": self.target_id,
            "payload": self.payload,
            "correlation_id": self.correlation_id,
            "causation_id": self.causation_id,
            "visible_in_glassbox": self.visible_in_glassbox,
            "importance": self.importance
        }

    def to_json(self) -> str:
        return json.dumps(self.to_dict())

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> Event:
        return cls(
            id=data.get("id", str(uuid4())),
            type=EventType(data.get("type", "system.status")),
            timestamp=data.get("timestamp", datetime.now().isoformat()),
            source_id=data.get("source_id", ""),
            source_type=data.get("source_type", ""),
            target_id=data.get("target_id"),
            payload=data.get("payload", {}),
            correlation_id=data.get("correlation_id"),
            causation_id=data.get("causation_id"),
            visible_in_glassbox=data.get("visible_in_glassbox", True),
            importance=data.get("importance", "normal")
        )


# Type alias for event handlers
EventHandler = Callable[[Event], None]
AsyncEventHandler = Callable[[Event], Any]  # Coroutine


class EventBus:
    """
    The central nervous system.

    All agents publish events here.
    All agents subscribe to events here.
    The glassbox UI subscribes to see everything.
    """

    def __init__(self, name: str = "main"):
        self.name = name
        self.id = str(uuid4())

        # Subscribers by event type
        self._subscribers: Dict[EventType, List[EventHandler]] = defaultdict(list)
        self._async_subscribers: Dict[EventType, List[AsyncEventHandler]] = defaultdict(list)

        # Wildcard subscribers (receive all events)
        self._wildcard_subscribers: List[EventHandler] = []
        self._async_wildcard_subscribers: List[AsyncEventHandler] = []

        # Event history for replay and debugging
        self._history: List[Event] = []
        self._history_limit = 10000

        # Active correlations (for tracing related events)
        self._correlations: Dict[str, List[str]] = defaultdict(list)

        # Statistics
        self._stats = {
            "events_published": 0,
            "events_by_type": defaultdict(int),
            "events_by_source": defaultdict(int)
        }

        # Running state
        self._running = False
        self._event_queue: asyncio.Queue = None

    def subscribe(
        self,
        event_type: EventType,
        handler: EventHandler
    ) -> Callable[[], None]:
        """
        Subscribe to events of a specific type.
        Returns an unsubscribe function.
        """
        self._subscribers[event_type].append(handler)

        def unsubscribe():
            self._subscribers[event_type].remove(handler)

        return unsubscribe

    def subscribe_async(
        self,
        event_type: EventType,
        handler: AsyncEventHandler
    ) -> Callable[[], None]:
        """Subscribe with an async handler."""
        self._async_subscribers[event_type].append(handler)

        def unsubscribe():
            self._async_subscribers[event_type].remove(handler)

        return unsubscribe

    def subscribe_all(self, handler: EventHandler) -> Callable[[], None]:
        """Subscribe to all events (wildcard)."""
        self._wildcard_subscribers.append(handler)

        def unsubscribe():
            self._wildcard_subscribers.remove(handler)

        return unsubscribe

    def subscribe_all_async(self, handler: AsyncEventHandler) -> Callable[[], None]:
        """Subscribe to all events with async handler."""
        self._async_wildcard_subscribers.append(handler)

        def unsubscribe():
            self._async_wildcard_subscribers.remove(handler)

        return unsubscribe

    def publish(self, event: Event) -> None:
        """
        Publish an event to the bus.
        Synchronously notifies all subscribers.
        """
        # Record in history
        self._record_event(event)

        # Track correlation
        if event.correlation_id:
            self._correlations[event.correlation_id].append(event.id)

        # Notify type-specific subscribers
        for handler in self._subscribers[event.type]:
            try:
                handler(event)
            except Exception as e:
                self._publish_error(event, e)

        # Notify wildcard subscribers
        for handler in self._wildcard_subscribers:
            try:
                handler(event)
            except Exception as e:
                self._publish_error(event, e)

    async def publish_async(self, event: Event) -> None:
        """Publish an event asynchronously."""
        # Record in history
        self._record_event(event)

        # Track correlation
        if event.correlation_id:
            self._correlations[event.correlation_id].append(event.id)

        # Gather all async handlers
        tasks = []

        for handler in self._async_subscribers[event.type]:
            tasks.append(handler(event))

        for handler in self._async_wildcard_subscribers:
            tasks.append(handler(event))

        # Also call sync handlers
        for handler in self._subscribers[event.type]:
            try:
                handler(event)
            except Exception as e:
                self._publish_error(event, e)

        for handler in self._wildcard_subscribers:
            try:
                handler(event)
            except Exception as e:
                self._publish_error(event, e)

        # Await async handlers
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)

    def emit(
        self,
        event_type: EventType,
        source_id: str,
        source_type: str,
        payload: Dict[str, Any],
        **kwargs
    ) -> Event:
        """
        Convenience method to create and publish an event.
        Returns the created event.
        """
        event = Event(
            type=event_type,
            source_id=source_id,
            source_type=source_type,
            payload=payload,
            **kwargs
        )
        self.publish(event)
        return event

    def get_history(
        self,
        event_type: Optional[EventType] = None,
        source_id: Optional[str] = None,
        limit: int = 100
    ) -> List[Event]:
        """Get event history with optional filters."""
        events = self._history

        if event_type:
            events = [e for e in events if e.type == event_type]

        if source_id:
            events = [e for e in events if e.source_id == source_id]

        return events[-limit:]

    def get_correlation_chain(self, correlation_id: str) -> List[Event]:
        """Get all events with a specific correlation ID."""
        event_ids = self._correlations.get(correlation_id, [])
        return [e for e in self._history if e.id in event_ids]

    def get_stats(self) -> Dict[str, Any]:
        """Get bus statistics."""
        return {
            "name": self.name,
            "events_published": self._stats["events_published"],
            "events_by_type": dict(self._stats["events_by_type"]),
            "events_by_source": dict(self._stats["events_by_source"]),
            "subscriber_count": sum(len(s) for s in self._subscribers.values()),
            "history_size": len(self._history)
        }

    def _record_event(self, event: Event) -> None:
        """Record event in history and update stats."""
        self._history.append(event)

        # Trim history if needed
        if len(self._history) > self._history_limit:
            self._history = self._history[-self._history_limit:]

        # Update stats
        self._stats["events_published"] += 1
        self._stats["events_by_type"][event.type.value] += 1
        self._stats["events_by_source"][event.source_id] += 1

    def _publish_error(self, original_event: Event, error: Exception) -> None:
        """Publish an error event when a handler fails."""
        error_event = Event(
            type=EventType.SYSTEM_STATUS,
            source_id="event_bus",
            source_type="system",
            payload={
                "error": str(error),
                "original_event_id": original_event.id,
                "original_event_type": original_event.type.value
            },
            importance="high"
        )
        # Directly record to avoid infinite loops
        self._record_event(error_event)


# Global event bus instance
_default_bus: Optional[EventBus] = None


def get_event_bus() -> EventBus:
    """Get or create the default event bus."""
    global _default_bus
    if _default_bus is None:
        _default_bus = EventBus("default")
    return _default_bus


def set_event_bus(bus: EventBus) -> None:
    """Set the default event bus."""
    global _default_bus
    _default_bus = bus
