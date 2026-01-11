"""
Co-Evolution Engine

The mechanism for intent and implementation to evolve together.
Not a one-way specification → implementation flow.
A mutual evolution where each informs the other.

This addresses the bootstrap paradox:
We build the bridge using the bridge.
Intent clarifies through implementation.
Implementation reveals hidden intent.
"""

from .engine import CoEvolutionEngine, EvolutionState
from .session import CoEvolutionSession, SessionEvent

__all__ = [
    'CoEvolutionEngine',
    'EvolutionState',
    'CoEvolutionSession',
    'SessionEvent'
]
