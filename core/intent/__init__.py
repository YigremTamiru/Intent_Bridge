"""
Intent Representation Module

Beyond natural language. Beyond formal specification.
A structural representation of intent that can be:
- Examined by both human and machine
- Transformed while preserving meaning
- Verified for alignment
- Evolved through collaboration
"""

from .schema import Intent, IntentNode, IntentGraph, IntentType, RelationType
from .operators import transform, compose, decompose, refine
from .embedding import IntentEmbedding, IntentEmbedder

__all__ = [
    'Intent',
    'IntentNode',
    'IntentGraph',
    'IntentType',
    'RelationType',
    'transform',
    'compose',
    'decompose',
    'refine',
    'IntentEmbedding',
    'IntentEmbedder'
]
