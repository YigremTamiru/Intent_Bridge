"""
Alignment Verification Module

Structural (not statistical) verification of alignment
between intent and output.

This is not "did the model produce good outputs on average."
This is "can we prove this output aligns with this intent."
"""

from .verifier import AlignmentVerifier, VerificationResult
from .structural import StructuralMatcher, MatchResult

__all__ = [
    'AlignmentVerifier',
    'VerificationResult',
    'StructuralMatcher',
    'MatchResult'
]
