"""
Event Bus - The Nerve System

This is the internal communication layer where agents speak to each other.
Every event is visible in the glassbox UI - full transparency.

The event bus enables:
- Agent-to-agent communication
- Intent transformation broadcasting
- Alignment status updates
- Real-time human visibility into agent operations
"""

from .bus import EventBus, Event, EventType
from .channels import Channel, AgentChannel, HumanChannel
from .subscribers import Subscriber, AgentSubscriber, GlassboxSubscriber

__all__ = [
    'EventBus',
    'Event',
    'EventType',
    'Channel',
    'AgentChannel',
    'HumanChannel',
    'Subscriber',
    'AgentSubscriber',
    'GlassboxSubscriber'
]
