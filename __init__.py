"""
Intent Bridge

A shared representational layer for human-machine co-evolution of intent.

This system addresses the fundamental gap between human intent and machine execution
by providing:

1. Intent Representation - Structured representation of intent beyond natural language
2. Transformation Tracking - How meaning transforms through processing layers
3. Alignment Verification - Structural (not statistical) verification of alignment
4. Co-Evolution - Mutual evolution of intent and understanding

Usage:
    from bridge import IntentBridge

    # Create bridge
    bridge = IntentBridge()

    # Start co-evolution session
    bridge.new_session("Your intent here")

    # Collaborate
    bridge.human_says("Clarification...")
    bridge.validate(node_id, is_valid=True)

    # Verify alignment
    bridge.verify("Implementation description")

    # Complete
    summary = bridge.complete()

For the agentic era: this is not a wrapper.
This is the missing layer.
"""

__version__ = "0.1.0"
__author__ = "Co-Architects"

from .bridge import IntentBridge, SharedSubstrate
from .core.intent import Intent, IntentGraph, IntentNode, IntentType
from .core.evolve import CoEvolutionSession, CoEvolutionEngine
from .core.verify import AlignmentVerifier, VerificationResult
from .core.trace import TransformationTracker, TraceAnalyzer

__all__ = [
    'IntentBridge',
    'SharedSubstrate',
    'Intent',
    'IntentGraph',
    'IntentNode',
    'IntentType',
    'CoEvolutionSession',
    'CoEvolutionEngine',
    'AlignmentVerifier',
    'VerificationResult',
    'TransformationTracker',
    'TraceAnalyzer'
]
