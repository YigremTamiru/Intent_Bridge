"""
Glassbox - Transparency UI System

The glassbox provides complete visibility into agent operations.
Nothing is hidden. Every thought, decision, and action is visible.

This is the window into the nerve system.
"""

from .state import GlassboxState, AgentView, IntentView
from .renderer import GlassboxRenderer

__all__ = [
    'GlassboxState',
    'AgentView',
    'IntentView',
    'GlassboxRenderer'
]
