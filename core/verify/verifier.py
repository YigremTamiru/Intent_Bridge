"""
Alignment Verifier

Verifies structural alignment between intent and output.
Not probabilistic. Not statistical. Structural.

The question is not "is this probably right?"
The question is "can we trace a valid path from intent to output?"
"""

from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Tuple
from enum import Enum

from core.intent.schema import IntentNode, IntentGraph, IntentType, RelationType
from core.intent.embedding import IntentEmbedding, IntentEmbedder, alignment_score
from core.trace.tracker import TraceChain, TracePoint


class VerificationStatus(Enum):
    """Result of alignment verification."""
    VERIFIED = "verified"              # Structural alignment confirmed
    PARTIAL = "partial"                # Some aspects align, others don't
    UNVERIFIED = "unverified"          # Cannot confirm alignment
    VIOLATED = "violated"              # Explicit misalignment detected
    UNDETERMINED = "undetermined"      # Insufficient information


@dataclass
class VerificationResult:
    """
    Complete result of alignment verification.
    """
    status: VerificationStatus
    confidence: float = 0.0  # 0-1, how confident in this result

    # Detailed analysis
    intent_coverage: float = 0.0      # What % of intent is addressed
    constraint_satisfaction: float = 0.0  # What % of constraints are met
    goal_achievement: float = 0.0     # What % of goals are achieved

    # Structural evidence
    verified_paths: List[Dict[str, Any]] = field(default_factory=list)
    broken_paths: List[Dict[str, Any]] = field(default_factory=list)
    missing_coverage: List[str] = field(default_factory=list)
    constraint_violations: List[str] = field(default_factory=list)

    # Trace-based verification
    trace_integrity: float = 0.0
    trace_alignment: float = 0.0

    # Human-readable summary
    summary: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return {
            "status": self.status.value,
            "confidence": self.confidence,
            "intent_coverage": self.intent_coverage,
            "constraint_satisfaction": self.constraint_satisfaction,
            "goal_achievement": self.goal_achievement,
            "verified_paths": self.verified_paths,
            "broken_paths": self.broken_paths,
            "missing_coverage": self.missing_coverage,
            "constraint_violations": self.constraint_violations,
            "trace_integrity": self.trace_integrity,
            "trace_alignment": self.trace_alignment,
            "summary": self.summary
        }


class AlignmentVerifier:
    """
    Verifies structural alignment between intent and output.

    Verification is based on:
    1. Traceability: Can we trace from output back to intent?
    2. Coverage: Does output address all aspects of intent?
    3. Constraint satisfaction: Are constraints respected?
    4. Goal achievement: Are goals met?
    """

    def __init__(self):
        self.embedder = IntentEmbedder()
        self.coverage_threshold = 0.8
        self.constraint_threshold = 1.0  # Constraints must be fully satisfied
        self.goal_threshold = 0.7

    def verify(
        self,
        intent: IntentGraph,
        output: IntentGraph,
        trace: Optional[TraceChain] = None
    ) -> VerificationResult:
        """
        Verify alignment between intent and output.

        Args:
            intent: The original intent graph
            output: The output represented as an intent graph
            trace: Optional trace chain showing transformations

        Returns:
            VerificationResult with detailed analysis
        """
        result = VerificationResult(status=VerificationStatus.UNDETERMINED)

        # Step 1: Compute embedding-based alignment
        intent_centroid = self.embedder.graph_centroid(intent)
        output_centroid = self.embedder.graph_centroid(output)
        embed_score, embed_details = alignment_score(intent_centroid, output_centroid)

        # Step 2: Analyze coverage
        coverage = self._analyze_coverage(intent, output)
        result.intent_coverage = coverage['coverage_score']
        result.missing_coverage = coverage['missing']

        # Step 3: Analyze constraint satisfaction
        constraint_analysis = self._analyze_constraints(intent, output)
        result.constraint_satisfaction = constraint_analysis['satisfaction']
        result.constraint_violations = constraint_analysis['violations']

        # Step 4: Analyze goal achievement
        goal_analysis = self._analyze_goals(intent, output)
        result.goal_achievement = goal_analysis['achievement']

        # Step 5: If trace provided, verify trace integrity
        if trace:
            result.trace_integrity = trace.integrity_score
            result.trace_alignment = trace.final_alignment
            path_analysis = self._analyze_paths(trace)
            result.verified_paths = path_analysis['verified']
            result.broken_paths = path_analysis['broken']

        # Step 6: Determine overall status
        result = self._determine_status(result, embed_score)

        # Step 7: Generate summary
        result.summary = self._generate_summary(result)

        return result

    def _analyze_coverage(
        self,
        intent: IntentGraph,
        output: IntentGraph
    ) -> Dict[str, Any]:
        """Check how much of the intent is covered by output."""
        if not intent.nodes:
            return {'coverage_score': 1.0, 'missing': []}

        covered = []
        missing = []

        intent_embeddings = self.embedder.embed_graph(intent)
        output_embeddings = self.embedder.embed_graph(output)

        for intent_id, intent_node in intent.nodes.items():
            intent_emb = intent_embeddings[intent_id]

            # Find best matching output node
            best_match = 0.0
            for output_id, output_emb in output_embeddings.items():
                similarity = intent_emb.similarity_to(output_emb)
                best_match = max(best_match, similarity)

            if best_match > 0.6:  # Threshold for "covered"
                covered.append(intent_id)
            else:
                missing.append(intent_node.natural[:50])

        coverage_score = len(covered) / len(intent.nodes) if intent.nodes else 1.0

        return {
            'coverage_score': coverage_score,
            'covered': covered,
            'missing': missing
        }

    def _analyze_constraints(
        self,
        intent: IntentGraph,
        output: IntentGraph
    ) -> Dict[str, Any]:
        """Check if constraints from intent are satisfied in output."""
        constraints = [
            n for n in intent.nodes.values()
            if n.intent_type == IntentType.CONSTRAINT
        ]

        if not constraints:
            return {'satisfaction': 1.0, 'violations': []}

        satisfied = 0
        violations = []

        for constraint in constraints:
            # Check if any output explicitly violates this constraint
            # (Simplified check - real implementation would be semantic)
            violated = False

            # Check for anti-goals that match constraint
            for output_node in output.nodes.values():
                if output_node.intent_type == IntentType.ANTI_GOAL:
                    # Check if output anti-goal conflicts with constraint
                    constraint_emb = self.embedder.embed_node(constraint)
                    output_emb = self.embedder.embed_node(output_node)
                    if constraint_emb.similarity_to(output_emb) > 0.5:
                        violated = True
                        violations.append(f"Constraint '{constraint.natural[:30]}...' may be violated")
                        break

            if not violated:
                satisfied += 1

        satisfaction = satisfied / len(constraints)

        return {
            'satisfaction': satisfaction,
            'satisfied': satisfied,
            'total': len(constraints),
            'violations': violations
        }

    def _analyze_goals(
        self,
        intent: IntentGraph,
        output: IntentGraph
    ) -> Dict[str, Any]:
        """Check if goals from intent are achieved in output."""
        goals = [
            n for n in intent.nodes.values()
            if n.intent_type == IntentType.GOAL
        ]

        if not goals:
            return {'achievement': 1.0, 'achieved': [], 'unmet': []}

        achieved = []
        unmet = []

        output_embeddings = self.embedder.embed_graph(output)

        for goal in goals:
            goal_emb = self.embedder.embed_node(goal)

            # Find best matching output
            best_match = 0.0
            for output_emb in output_embeddings.values():
                similarity = goal_emb.similarity_to(output_emb)
                best_match = max(best_match, similarity)

            if best_match > 0.5:
                achieved.append(goal.id)
            else:
                unmet.append(goal.natural[:50])

        achievement = len(achieved) / len(goals)

        return {
            'achievement': achievement,
            'achieved': achieved,
            'unmet': unmet
        }

    def _analyze_paths(
        self,
        trace: TraceChain
    ) -> Dict[str, Any]:
        """Analyze transformation paths for integrity."""
        verified = []
        broken = []

        for i, point in enumerate(trace.trace_points):
            path_info = {
                'index': i,
                'operation': point.operation,
                'alignment': point.alignment_score,
                'lost': point.lost
            }

            if point.alignment_score > 0.7 and len(point.lost) < 3:
                verified.append(path_info)
            else:
                broken.append(path_info)

        return {
            'verified': verified,
            'broken': broken
        }

    def _determine_status(
        self,
        result: VerificationResult,
        embed_score: float
    ) -> VerificationResult:
        """Determine overall verification status."""

        # Check for violations first
        if result.constraint_violations:
            result.status = VerificationStatus.VIOLATED
            result.confidence = 0.9
            return result

        # Calculate composite score
        scores = [
            result.intent_coverage,
            result.constraint_satisfaction,
            result.goal_achievement,
            embed_score
        ]

        # Add trace scores if available
        if result.trace_integrity > 0:
            scores.extend([result.trace_integrity, result.trace_alignment])

        avg_score = sum(scores) / len(scores)

        # Determine status based on scores
        if avg_score >= 0.9 and result.constraint_satisfaction == 1.0:
            result.status = VerificationStatus.VERIFIED
            result.confidence = avg_score
        elif avg_score >= 0.6:
            result.status = VerificationStatus.PARTIAL
            result.confidence = avg_score
        elif avg_score >= 0.3:
            result.status = VerificationStatus.UNVERIFIED
            result.confidence = 1.0 - avg_score
        else:
            result.status = VerificationStatus.VIOLATED
            result.confidence = 1.0 - avg_score

        return result

    def _generate_summary(self, result: VerificationResult) -> str:
        """Generate human-readable summary."""
        lines = [f"Verification Status: {result.status.value.upper()}"]
        lines.append(f"Confidence: {result.confidence:.1%}")
        lines.append("")
        lines.append(f"Intent Coverage: {result.intent_coverage:.1%}")
        lines.append(f"Constraint Satisfaction: {result.constraint_satisfaction:.1%}")
        lines.append(f"Goal Achievement: {result.goal_achievement:.1%}")

        if result.missing_coverage:
            lines.append("")
            lines.append("Missing Coverage:")
            for m in result.missing_coverage[:3]:
                lines.append(f"  - {m}")

        if result.constraint_violations:
            lines.append("")
            lines.append("Constraint Violations:")
            for v in result.constraint_violations:
                lines.append(f"  - {v}")

        if result.trace_integrity > 0:
            lines.append("")
            lines.append(f"Trace Integrity: {result.trace_integrity:.1%}")
            lines.append(f"Trace Alignment: {result.trace_alignment:.1%}")

        return "\n".join(lines)


def quick_verify(
    intent_description: str,
    output_description: str
) -> Tuple[VerificationStatus, float]:
    """
    Quick verification between two descriptions.
    Returns status and confidence.
    """
    from core.intent.schema import Intent, IntentGraph

    # Create simple graphs
    intent_graph = IntentGraph("quick_intent")
    intent_node = Intent(intent_description, IntentType.GOAL)
    intent_graph.add_node(intent_node)

    output_graph = IntentGraph("quick_output")
    output_node = Intent(output_description, IntentType.GOAL, source="machine")
    output_graph.add_node(output_node)

    # Verify
    verifier = AlignmentVerifier()
    result = verifier.verify(intent_graph, output_graph)

    return result.status, result.confidence
