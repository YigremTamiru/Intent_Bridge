"""
Communication Channels

Structured channels for different types of communication.
Agents communicate through channels, not direct calls.
This ensures all communication is visible and traceable.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Callable
from uuid import uuid4
from datetime import datetime
from enum import Enum

from .bus import EventBus, Event, EventType, get_event_bus


class ChannelType(Enum):
    """Types of communication channels."""
    AGENT = "agent"           # Agent-to-agent
    HUMAN = "human"           # Human-facing
    SYSTEM = "system"         # System internal
    BROADCAST = "broadcast"   # All subscribers


@dataclass
class Message:
    """A message sent through a channel."""
    id: str = field(default_factory=lambda: str(uuid4()))
    channel_id: str = ""
    sender_id: str = ""
    content: Any = None
    metadata: Dict[str, Any] = field(default_factory=dict)
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())

    # Threading
    reply_to: Optional[str] = None  # Message ID this replies to
    thread_id: Optional[str] = None  # Conversation thread

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "channel_id": self.channel_id,
            "sender_id": self.sender_id,
            "content": self.content,
            "metadata": self.metadata,
            "timestamp": self.timestamp,
            "reply_to": self.reply_to,
            "thread_id": self.thread_id
        }


class Channel:
    """
    Base communication channel.

    Channels provide structured communication between participants.
    All messages are published to the event bus for visibility.
    """

    def __init__(
        self,
        name: str,
        channel_type: ChannelType,
        bus: Optional[EventBus] = None
    ):
        self.id = str(uuid4())
        self.name = name
        self.channel_type = channel_type
        self.bus = bus or get_event_bus()

        # Participants
        self.participants: Dict[str, Dict[str, Any]] = {}

        # Message history
        self.messages: List[Message] = []

        # Message handlers
        self._handlers: List[Callable[[Message], None]] = []

    def join(self, participant_id: str, metadata: Dict[str, Any] = None) -> None:
        """Add a participant to the channel."""
        self.participants[participant_id] = {
            "joined_at": datetime.now().isoformat(),
            "metadata": metadata or {}
        }

        self.bus.emit(
            EventType.SYSTEM_STATUS,
            source_id=participant_id,
            source_type="channel",
            payload={
                "action": "joined_channel",
                "channel_id": self.id,
                "channel_name": self.name
            }
        )

    def leave(self, participant_id: str) -> None:
        """Remove a participant from the channel."""
        if participant_id in self.participants:
            del self.participants[participant_id]

            self.bus.emit(
                EventType.SYSTEM_STATUS,
                source_id=participant_id,
                source_type="channel",
                payload={
                    "action": "left_channel",
                    "channel_id": self.id,
                    "channel_name": self.name
                }
            )

    def send(
        self,
        sender_id: str,
        content: Any,
        metadata: Dict[str, Any] = None,
        reply_to: Optional[str] = None
    ) -> Message:
        """Send a message to the channel."""
        message = Message(
            channel_id=self.id,
            sender_id=sender_id,
            content=content,
            metadata=metadata or {},
            reply_to=reply_to,
            thread_id=self._get_thread_id(reply_to)
        )

        self.messages.append(message)

        # Publish to event bus
        self.bus.emit(
            EventType.AGENT_TO_AGENT if self.channel_type == ChannelType.AGENT else EventType.SYSTEM_STATUS,
            source_id=sender_id,
            source_type="agent" if self.channel_type == ChannelType.AGENT else "system",
            payload={
                "message": message.to_dict(),
                "channel_name": self.name
            },
            correlation_id=message.thread_id
        )

        # Notify handlers
        for handler in self._handlers:
            try:
                handler(message)
            except Exception:
                pass  # Don't let handler errors break message flow

        return message

    def on_message(self, handler: Callable[[Message], None]) -> Callable[[], None]:
        """Register a message handler. Returns unsubscribe function."""
        self._handlers.append(handler)

        def unsubscribe():
            self._handlers.remove(handler)

        return unsubscribe

    def get_messages(self, limit: int = 50, thread_id: Optional[str] = None) -> List[Message]:
        """Get recent messages, optionally filtered by thread."""
        msgs = self.messages
        if thread_id:
            msgs = [m for m in msgs if m.thread_id == thread_id]
        return msgs[-limit:]

    def _get_thread_id(self, reply_to: Optional[str]) -> Optional[str]:
        """Get or create thread ID based on reply_to."""
        if not reply_to:
            return str(uuid4())  # New thread

        # Find the original message
        for msg in self.messages:
            if msg.id == reply_to:
                return msg.thread_id or msg.id

        return str(uuid4())


class AgentChannel(Channel):
    """
    Channel specifically for agent-to-agent communication.

    Features:
    - Structured message formats for agent operations
    - Intent context preservation
    - Automatic trace correlation
    """

    def __init__(self, name: str = "agent_channel", bus: Optional[EventBus] = None):
        super().__init__(name, ChannelType.AGENT, bus)

    def request_clarification(
        self,
        from_agent: str,
        to_agent: str,
        about: str,
        context: Dict[str, Any] = None
    ) -> Message:
        """One agent requests clarification from another."""
        return self.send(
            sender_id=from_agent,
            content={
                "type": "clarification_request",
                "to": to_agent,
                "about": about,
                "context": context or {}
            },
            metadata={"message_type": "request"}
        )

    def provide_inference(
        self,
        from_agent: str,
        inference: str,
        confidence: float,
        supporting_data: Dict[str, Any] = None
    ) -> Message:
        """Agent shares an inference with others."""
        return self.send(
            sender_id=from_agent,
            content={
                "type": "inference",
                "inference": inference,
                "confidence": confidence,
                "supporting_data": supporting_data or {}
            },
            metadata={"message_type": "inference"}
        )

    def report_alignment_status(
        self,
        from_agent: str,
        status: str,
        score: float,
        details: Dict[str, Any] = None
    ) -> Message:
        """Agent reports alignment status."""
        self.bus.emit(
            EventType.ALIGNMENT_CHECK,
            source_id=from_agent,
            source_type="agent",
            payload={
                "status": status,
                "score": score,
                "details": details or {}
            },
            importance="high" if score < 0.5 else "normal"
        )

        return self.send(
            sender_id=from_agent,
            content={
                "type": "alignment_report",
                "status": status,
                "score": score,
                "details": details or {}
            },
            metadata={"message_type": "status"}
        )

    def coordinate_action(
        self,
        from_agent: str,
        action: str,
        required_agents: List[str],
        action_data: Dict[str, Any] = None
    ) -> Message:
        """Coordinate an action requiring multiple agents."""
        return self.send(
            sender_id=from_agent,
            content={
                "type": "coordination",
                "action": action,
                "required_agents": required_agents,
                "action_data": action_data or {}
            },
            metadata={"message_type": "coordination", "urgent": True}
        )


class HumanChannel(Channel):
    """
    Channel for human-facing communication.

    Features:
    - Simplified message format for human readability
    - Glassbox visibility events
    - Intent translation
    """

    def __init__(self, name: str = "human_channel", bus: Optional[EventBus] = None):
        super().__init__(name, ChannelType.HUMAN, bus)

    def present_to_human(
        self,
        from_agent: str,
        message: str,
        message_type: str = "info",
        requires_response: bool = False,
        options: List[str] = None
    ) -> Message:
        """Present information to human through glassbox."""
        self.bus.emit(
            EventType.AGENT_TO_HUMAN,
            source_id=from_agent,
            source_type="agent",
            payload={
                "message": message,
                "type": message_type,
                "requires_response": requires_response,
                "options": options or []
            }
        )

        return self.send(
            sender_id=from_agent,
            content={
                "type": "human_presentation",
                "message": message,
                "message_type": message_type,
                "requires_response": requires_response,
                "options": options or []
            },
            metadata={"for_human": True}
        )

    def receive_human_input(
        self,
        human_id: str,
        input_text: str,
        input_type: str = "text",
        context: Dict[str, Any] = None
    ) -> Message:
        """Receive input from human."""
        self.bus.emit(
            EventType.HUMAN_TO_AGENT,
            source_id=human_id,
            source_type="human",
            payload={
                "input": input_text,
                "type": input_type,
                "context": context or {}
            }
        )

        return self.send(
            sender_id=human_id,
            content={
                "type": "human_input",
                "input": input_text,
                "input_type": input_type
            },
            metadata={"from_human": True}
        )

    def request_validation(
        self,
        from_agent: str,
        item_to_validate: str,
        item_id: str,
        validation_options: List[str] = None
    ) -> Message:
        """Request human validation of an item."""
        self.bus.emit(
            EventType.AGENT_TO_HUMAN,
            source_id=from_agent,
            source_type="agent",
            payload={
                "action": "validation_request",
                "item": item_to_validate,
                "item_id": item_id,
                "options": validation_options or ["approve", "reject", "modify"]
            },
            importance="high"
        )

        return self.send(
            sender_id=from_agent,
            content={
                "type": "validation_request",
                "item": item_to_validate,
                "item_id": item_id,
                "options": validation_options or ["approve", "reject", "modify"]
            },
            metadata={"requires_response": True, "for_human": True}
        )

    def update_glassbox(
        self,
        source_id: str,
        update_type: str,
        content: Dict[str, Any]
    ) -> None:
        """Send an update to the glassbox UI."""
        self.bus.emit(
            EventType.GLASSBOX_UPDATE,
            source_id=source_id,
            source_type="system",
            payload={
                "update_type": update_type,
                "content": content
            }
        )
