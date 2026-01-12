"""
Transformation Tracker

The core mechanism for tracking how intent transforms through processing.
Every transformation is recorded. Every loss is documented.
This is how we make the formalization trap visible.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Callable
from uuid import uuid4
from datetime import datetime
import json

from core.intent.schema import IntentNode, IntentGraph
from core.intent.embedding import IntentEmbedding, IntentEmbedder, alignment_score


@dataclass
class TracePoint:
    """
    A single point in the transformation trace.
    Captures the state of intent at a moment in processing.
    """
    id: str = field(default_factory=lambda: str(uuid4()))
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())

    # What was transformed
    input_state: Dict[str, Any] = field(default_factory=dict)
    output_state: Dict[str, Any] = field(default_factory=dict)

    # Embedding states for geometric analysis
    input_embedding: Optional[Dict[str, float]] = None
    output_embedding: Optional[Dict[str, float]] = None

    # The transformation applied
    operation: str = ""
    operation_params: Dict[str, Any] = field(default_factory=dict)

    # What happened to meaning
    preserved: List[str] = field(default_factory=list)
    lost: List[str] = field(default_factory=list)
    transformed: List[str] = field(default_factory=list)
    emerged: List[str] = field(default_factory=list)  # New meaning that appeared

    # Alignment tracking
    alignment_score: float = 1.0
    alignment_details: Dict[str, float] = field(default_factory=dict)

    # Opacity changes
    opacity_before: float = 0.0
    opacity_after: float = 0.0
    opacity_delta: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "timestamp": self.timestamp,
            "operation": self.operation,
            "operation_params": self.operation_params,
            "preserved": self.preserved,
            "lost": self.lost,
            "transformed": self.transformed,
            "emerged": self.emerged,
            "alignment_score": self.alignment_score,
            "alignment_details": self.alignment_details,
            "opacity_delta": self.opacity_delta
        }


@dataclass
class TraceChain:
    """
    A complete chain of transformations from intent to output.
    This is the audit trail that makes alignment verifiable.
    """
    id: str = field(default_factory=lambda: str(uuid4()))
    name: str = "unnamed_trace"
    created: str = field(default_factory=lambda: datetime.now().isoformat())

    # The chain
    origin_intent: Optional[Dict[str, Any]] = None
    trace_points: List[TracePoint] = field(default_factory=list)

    # Summary metrics
    total_alignment_drift: float = 0.0
    total_opacity_drift: float = 0.0
    critical_losses: List[str] = field(default_factory=list)

    def add_point(self, point: TracePoint) -> None:
        """Add a transformation point to the chain."""
        if self.trace_points:
            # Calculate cumulative drift
            prev = self.trace_points[-1]
            self.total_alignment_drift += (1.0 - point.alignment_score)
            self.total_opacity_drift += point.opacity_delta

        self.trace_points.append(point)

        # Track critical losses
        for loss in point.lost:
            if loss not in self.critical_losses:
                self.critical_losses.append(loss)

    @property
    def length(self) -> int:
        return len(self.trace_points)

    @property
    def final_alignment(self) -> float:
        """Alignment of final output to original intent."""
        if not self.trace_points:
            return 1.0
        # Compound alignment through chain
        alignment = 1.0
        for point in self.trace_points:
            alignment *= point.alignment_score
        return alignment

    @property
    def integrity_score(self) -> float:
        """
        How much of the original intent survived the chain.
        This is the key metric for the formalization trap.
        """
        if not self.trace_points:
            return 1.0

        total_preserved = sum(len(p.preserved) for p in self.trace_points)
        total_lost = sum(len(p.lost) for p in self.trace_points)

        if total_preserved + total_lost == 0:
            return 1.0

        return total_preserved / (total_preserved + total_lost)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "created": self.created,
            "origin_intent": self.origin_intent,
            "trace_points": [p.to_dict() for p in self.trace_points],
            "total_alignment_drift": self.total_alignment_drift,
            "total_opacity_drift": self.total_opacity_drift,
            "critical_losses": self.critical_losses,
            "final_alignment": self.final_alignment,
            "integrity_score": self.integrity_score
        }

    def to_json(self, indent: int = 2) -> str:
        return json.dumps(self.to_dict(), indent=indent)


class TransformationTracker:
    """
    The main tracker that observes and records transformations.

    Use this to wrap any transformation operation and automatically
    build the trace chain.
    """

    def __init__(self, name: str = "default"):
        self.name = name
        self.embedder = IntentEmbedder()
        self.active_chains: Dict[str, TraceChain] = {}

    def start_chain(self, intent: IntentNode, name: str = "") -> str:
        """Start tracking a new transformation chain from an intent."""
        chain = TraceChain(
            name=name or f"chain_{len(self.active_chains)}",
            origin_intent=intent.to_dict()
        )
        self.active_chains[chain.id] = chain
        return chain.id

    def record(
        self,
        chain_id: str,
        operation: str,
        input_node: IntentNode,
        output_node: IntentNode,
        preserved: List[str] = None,
        lost: List[str] = None,
        transformed: List[str] = None,
        emerged: List[str] = None,
        params: Dict[str, Any] = None
    ) -> TracePoint:
        """Record a transformation in the chain."""

        chain = self.active_chains.get(chain_id)
        if not chain:
            raise ValueError(f"No active chain with id {chain_id}")

        # Compute embeddings
        input_emb = self.embedder.embed_node(input_node)
        output_emb = self.embedder.embed_node(output_node)

        # Compute alignment
        align_score, align_details = alignment_score(input_emb, output_emb)

        # Create trace point
        point = TracePoint(
            input_state=input_node.to_dict(),
            output_state=output_node.to_dict(),
            input_embedding=input_emb.to_dict(),
            output_embedding=output_emb.to_dict(),
            operation=operation,
            operation_params=params or {},
            preserved=preserved or [],
            lost=lost or [],
            transformed=transformed or [],
            emerged=emerged or [],
            alignment_score=align_score,
            alignment_details=align_details,
            opacity_before=input_emb.opacity_score,
            opacity_after=output_emb.opacity_score,
            opacity_delta=output_emb.opacity_score - input_emb.opacity_score
        )

        chain.add_point(point)
        return point

    def end_chain(self, chain_id: str) -> TraceChain:
        """Complete and return a transformation chain."""
        chain = self.active_chains.pop(chain_id, None)
        if not chain:
            raise ValueError(f"No active chain with id {chain_id}")
        return chain

    def get_chain(self, chain_id: str) -> Optional[TraceChain]:
        """Get a chain without ending it."""
        return self.active_chains.get(chain_id)

    def wrap_transform(
        self,
        chain_id: str,
        operation: str,
        transformer: Callable[[IntentNode], IntentNode]
    ) -> Callable[[IntentNode], IntentNode]:
        """
        Wrap a transformation function with automatic tracking.

        Returns a new function that performs the transformation
        and records it in the trace chain.
        """
        def tracked_transform(node: IntentNode) -> IntentNode:
            # Capture pre-state
            pre_state = node.to_dict()

            # Apply transformation
            result = transformer(node)

            # Capture post-state and analyze
            post_state = result.to_dict()

            # Auto-detect what changed
            preserved = []
            lost = []
            transformed = []

            for key in pre_state:
                if key in ['id', 'version', 'derivation_chain', 'previous_versions']:
                    continue
                pre_val = pre_state.get(key)
                post_val = post_state.get(key)

                if pre_val == post_val:
                    preserved.append(key)
                elif post_val is None or post_val == "" or post_val == []:
                    lost.append(key)
                else:
                    transformed.append(key)

            # Record the transformation
            self.record(
                chain_id=chain_id,
                operation=operation,
                input_node=node,
                output_node=result,
                preserved=preserved,
                lost=lost,
                transformed=transformed
            )

            return result

        return tracked_transform
