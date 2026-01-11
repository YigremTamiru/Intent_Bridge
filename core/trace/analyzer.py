"""
Trace Analyzer

Analyzes transformation chains to understand meaning drift,
identify critical loss points, and quantify the formalization trap.
"""

from dataclasses import dataclass, field
from typing import List, Dict, Any, Tuple, Optional
from .tracker import TraceChain, TracePoint


@dataclass
class MeaningDrift:
    """
    Analysis of how meaning drifted through transformations.
    """
    chain_id: str
    chain_name: str

    # Overall metrics
    total_transformations: int = 0
    final_alignment: float = 1.0
    integrity_score: float = 1.0

    # Drift analysis
    max_single_drift: float = 0.0
    max_drift_operation: str = ""
    cumulative_drift: float = 0.0

    # Loss analysis
    total_aspects_preserved: int = 0
    total_aspects_lost: int = 0
    total_aspects_transformed: int = 0
    critical_loss_points: List[Dict[str, Any]] = field(default_factory=list)

    # Opacity analysis
    initial_opacity: float = 0.0
    final_opacity: float = 0.0
    opacity_trajectory: List[float] = field(default_factory=list)

    # Recommendations
    warnings: List[str] = field(default_factory=list)
    recommendations: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "chain_id": self.chain_id,
            "chain_name": self.chain_name,
            "total_transformations": self.total_transformations,
            "final_alignment": self.final_alignment,
            "integrity_score": self.integrity_score,
            "max_single_drift": self.max_single_drift,
            "max_drift_operation": self.max_drift_operation,
            "cumulative_drift": self.cumulative_drift,
            "total_aspects_preserved": self.total_aspects_preserved,
            "total_aspects_lost": self.total_aspects_lost,
            "total_aspects_transformed": self.total_aspects_transformed,
            "critical_loss_points": self.critical_loss_points,
            "initial_opacity": self.initial_opacity,
            "final_opacity": self.final_opacity,
            "opacity_trajectory": self.opacity_trajectory,
            "warnings": self.warnings,
            "recommendations": self.recommendations
        }


class TraceAnalyzer:
    """
    Analyzes transformation traces to identify where meaning
    is preserved, lost, or transformed.
    """

    def __init__(self):
        self.drift_threshold = 0.2  # Flag operations with >20% drift
        self.loss_threshold = 3     # Flag operations losing >3 aspects
        self.opacity_threshold = 0.3  # Flag opacity increases >0.3

    def analyze(self, chain: TraceChain) -> MeaningDrift:
        """Perform complete analysis on a transformation chain."""

        drift = MeaningDrift(
            chain_id=chain.id,
            chain_name=chain.name,
            total_transformations=chain.length,
            final_alignment=chain.final_alignment,
            integrity_score=chain.integrity_score
        )

        if not chain.trace_points:
            return drift

        # Analyze each transformation point
        for i, point in enumerate(chain.trace_points):
            # Track preserved/lost/transformed
            drift.total_aspects_preserved += len(point.preserved)
            drift.total_aspects_lost += len(point.lost)
            drift.total_aspects_transformed += len(point.transformed)

            # Track drift
            point_drift = 1.0 - point.alignment_score
            drift.cumulative_drift += point_drift

            if point_drift > drift.max_single_drift:
                drift.max_single_drift = point_drift
                drift.max_drift_operation = point.operation

            # Track critical loss points
            if len(point.lost) >= self.loss_threshold or point_drift > self.drift_threshold:
                drift.critical_loss_points.append({
                    "index": i,
                    "operation": point.operation,
                    "lost": point.lost,
                    "drift": point_drift,
                    "alignment_after": point.alignment_score
                })

            # Track opacity
            drift.opacity_trajectory.append(point.opacity_after)

        # Set initial and final opacity
        drift.initial_opacity = chain.trace_points[0].opacity_before
        drift.final_opacity = chain.trace_points[-1].opacity_after

        # Generate warnings and recommendations
        self._generate_insights(drift, chain)

        return drift

    def _generate_insights(self, drift: MeaningDrift, chain: TraceChain) -> None:
        """Generate warnings and recommendations based on analysis."""

        # Alignment warnings
        if drift.final_alignment < 0.5:
            drift.warnings.append(
                f"CRITICAL: Final alignment ({drift.final_alignment:.2f}) is below 50%. "
                "Original intent may be significantly distorted."
            )
        elif drift.final_alignment < 0.8:
            drift.warnings.append(
                f"WARNING: Final alignment ({drift.final_alignment:.2f}) is below 80%. "
                "Review transformation chain for meaning loss."
            )

        # Integrity warnings
        if drift.integrity_score < 0.5:
            drift.warnings.append(
                f"CRITICAL: Integrity score ({drift.integrity_score:.2f}) indicates "
                "more aspects lost than preserved. Formalization trap detected."
            )

        # Opacity warnings
        opacity_increase = drift.final_opacity - drift.initial_opacity
        if opacity_increase > self.opacity_threshold:
            drift.warnings.append(
                f"WARNING: Opacity increased by {opacity_increase:.2f}. "
                "Transformations are making intent less clear."
            )

        # Critical loss point warnings
        for loss_point in drift.critical_loss_points:
            drift.warnings.append(
                f"Loss at '{loss_point['operation']}': {', '.join(loss_point['lost'])}"
            )

        # Recommendations
        if drift.max_single_drift > 0.3:
            drift.recommendations.append(
                f"Consider breaking '{drift.max_drift_operation}' into smaller steps "
                "to reduce single-transformation drift."
            )

        if drift.total_aspects_lost > drift.total_aspects_preserved:
            drift.recommendations.append(
                "More aspects are being lost than preserved. Consider using "
                "compose(type='union') instead of synthesis to retain nuance."
            )

        if opacity_increase > 0:
            drift.recommendations.append(
                "Opacity is increasing through transformations. Consider adding "
                "human checkpoints to clarify intermediate states."
            )

        if not drift.warnings:
            drift.recommendations.append(
                "Transformation chain appears healthy. Final alignment and "
                "integrity are within acceptable bounds."
            )

    def compare_chains(
        self,
        chain_a: TraceChain,
        chain_b: TraceChain
    ) -> Dict[str, Any]:
        """
        Compare two transformation chains.
        Useful for evaluating different approaches to the same intent.
        """
        analysis_a = self.analyze(chain_a)
        analysis_b = self.analyze(chain_b)

        comparison = {
            "chain_a": {
                "id": chain_a.id,
                "name": chain_a.name,
                "final_alignment": analysis_a.final_alignment,
                "integrity_score": analysis_a.integrity_score,
                "total_lost": analysis_a.total_aspects_lost
            },
            "chain_b": {
                "id": chain_b.id,
                "name": chain_b.name,
                "final_alignment": analysis_b.final_alignment,
                "integrity_score": analysis_b.integrity_score,
                "total_lost": analysis_b.total_aspects_lost
            },
            "better_alignment": "a" if analysis_a.final_alignment > analysis_b.final_alignment else "b",
            "better_integrity": "a" if analysis_a.integrity_score > analysis_b.integrity_score else "b",
            "fewer_losses": "a" if analysis_a.total_aspects_lost < analysis_b.total_aspects_lost else "b"
        }

        return comparison

    def find_recovery_points(self, chain: TraceChain) -> List[Dict[str, Any]]:
        """
        Identify points where lost meaning could potentially be recovered.
        These are points before significant losses occurred.
        """
        recovery_points = []

        for i, point in enumerate(chain.trace_points):
            if len(point.lost) >= self.loss_threshold:
                # The point BEFORE this is a recovery point
                if i > 0:
                    prev_point = chain.trace_points[i - 1]
                    recovery_points.append({
                        "recovery_index": i - 1,
                        "recovery_point_id": prev_point.id,
                        "before_operation": point.operation,
                        "would_recover": point.lost,
                        "alignment_at_recovery": prev_point.alignment_score
                    })

        return recovery_points
