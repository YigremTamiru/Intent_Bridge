"""
Transformation Trace Module

Tracks how meaning transforms through processing layers.
This is the foundation for understanding how intent survives
(or dies) through the system.

Not post-hoc interpretability. Real-time transformation tracking.
"""

from .tracker import TransformationTracker, TraceChain
from .analyzer import TraceAnalyzer, MeaningDrift

__all__ = [
    'TransformationTracker',
    'TraceChain',
    'TraceAnalyzer',
    'MeaningDrift'
]
