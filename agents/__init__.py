"""
Co-Worker Agents

Specialized agents that can work with the Intent Bridge system.
These agents demonstrate how the bridge can be used by AI systems
to maintain alignment with human intent.

The key: agents don't just execute.
They evolve understanding with humans through the bridge.
"""

from .base import BaseAgent, AgentCapability
from .clarifier import ClarifierAgent
from .implementer import ImplementerAgent

__all__ = [
    'BaseAgent',
    'AgentCapability',
    'ClarifierAgent',
    'ImplementerAgent'
]
