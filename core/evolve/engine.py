"""
Co-Evolution Engine

The core engine for mutual evolution of intent and implementation.

The key insight: Intent is not static input to be implemented.
Intent evolves through the act of implementation.
Implementation reveals what was implicit in intent.
Both parties (human and machine) learn through the process.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Callable, Tuple
from uuid import uuid4
from datetime import datetime
from enum import Enum
import json

from core.intent.schema import IntentNode, IntentGraph, IntentType, RelationType
from core.intent.operators import transform, compose, refine, TransformationRecord
from core.intent.embedding import IntentEmbedder, IntentEmbedding
from core.trace.tracker import TransformationTracker, TraceChain
from core.verify.verifier import AlignmentVerifier, VerificationResult


class EvolutionPhase(Enum):
    """Phases in the co-evolution process."""
    INITIALIZATION = "initialization"   # Initial intent capture
    EXPLORATION = "exploration"         # Discovering hidden structure
    REFINEMENT = "refinement"           # Clarifying through iteration
    IMPLEMENTATION = "implementation"   # Building toward output
    VERIFICATION = "verification"       # Checking alignment
    INTEGRATION = "integration"         # Merging learnings back


@dataclass
class EvolutionState:
    """
    The current state of co-evolution.
    Captures what both human and machine know/believe.
    """
    id: str = field(default_factory=lambda: str(uuid4()))
    phase: EvolutionPhase = EvolutionPhase.INITIALIZATION

    # Current intent understanding
    intent_graph: Optional[IntentGraph] = None

    # What human has clarified
    human_clarifications: List[Dict[str, Any]] = field(default_factory=list)

    # What machine has inferred
    machine_inferences: List[Dict[str, Any]] = field(default_factory=list)

    # Points of uncertainty (where four-way opacity lives)
    uncertainty_points: List[Dict[str, Any]] = field(default_factory=list)

    # Evolution history
    evolution_log: List[Dict[str, Any]] = field(default_factory=list)

    # Metrics
    total_evolutions: int = 0
    clarity_score: float = 0.0  # 0 = opaque, 1 = clear to both parties

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "phase": self.phase.value,
            "intent_graph": self.intent_graph.to_dict() if self.intent_graph else None,
            "human_clarifications": self.human_clarifications,
            "machine_inferences": self.machine_inferences,
            "uncertainty_points": self.uncertainty_points,
            "total_evolutions": self.total_evolutions,
            "clarity_score": self.clarity_score
        }


class CoEvolutionEngine:
    """
    The engine that manages co-evolution between human and machine.

    This is not a workflow. It's an interactive process where:
    - Human expresses intent (imperfectly)
    - Machine interprets (imperfectly)
    - Both learn from the gap
    - Intent and understanding co-evolve
    """

    def __init__(self):
        self.embedder = IntentEmbedder()
        self.tracker = TransformationTracker("co-evolution")
        self.verifier = AlignmentVerifier()
        self.state: Optional[EvolutionState] = None
        self.trace_chain_id: Optional[str] = None

    def initialize(self, initial_intent: str, name: str = "session") -> EvolutionState:
        """
        Start a new co-evolution session with initial intent expression.
        """
        # Create initial intent node
        intent_node = IntentNode(
            intent_type=IntentType.GOAL,
            natural=initial_intent,
            source="human",
            human_uncertainty=0.3,  # Human never fully knows their intent
            machine_uncertainty=0.5  # Machine starts more uncertain
        )

        # Create intent graph
        graph = IntentGraph(name)
        graph.add_node(intent_node)

        # Initialize state
        self.state = EvolutionState(
            phase=EvolutionPhase.INITIALIZATION,
            intent_graph=graph,
            clarity_score=self._compute_clarity(graph)
        )

        # Start transformation tracking
        self.trace_chain_id = self.tracker.start_chain(intent_node, name)

        # Log initialization
        self._log_evolution("initialized", {
            "initial_intent": initial_intent,
            "initial_clarity": self.state.clarity_score
        })

        return self.state

    def human_clarifies(
        self,
        clarification: str,
        target_node_id: Optional[str] = None,
        clarification_type: str = "refinement"
    ) -> EvolutionState:
        """
        Human provides clarification about intent.
        This reduces human uncertainty and potentially machine uncertainty.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        graph = self.state.intent_graph

        if target_node_id and target_node_id in graph.nodes:
            # Refine specific node
            target = graph.nodes[target_node_id]
            refined, record = refine(target, clarification, source="human")

            # Update graph
            graph.nodes[refined.id] = refined

            # Connect to original
            graph.connect(
                refined.id, target_node_id,
                RelationType.REFINES,
                rationale=f"Human clarification: {clarification[:50]}"
            )

            # Record in trace
            if self.trace_chain_id:
                self.tracker.record(
                    self.trace_chain_id,
                    "human_clarifies",
                    target,
                    refined,
                    preserved=record.preserved,
                    transformed=record.transformed,
                    params={"clarification": clarification}
                )
        else:
            # Add new clarification node
            new_node = IntentNode(
                intent_type=self._infer_type(clarification_type),
                natural=clarification,
                source="human",
                human_uncertainty=0.2,  # Human clarifications are clearer
                machine_uncertainty=0.4
            )
            graph.add_node(new_node)

        # Record clarification
        self.state.human_clarifications.append({
            "timestamp": datetime.now().isoformat(),
            "clarification": clarification,
            "target": target_node_id,
            "type": clarification_type
        })

        # Update state
        self.state.clarity_score = self._compute_clarity(graph)
        self.state.total_evolutions += 1
        self._advance_phase()

        self._log_evolution("human_clarified", {
            "clarification": clarification[:100],
            "new_clarity": self.state.clarity_score
        })

        return self.state

    def machine_infers(
        self,
        inference: str,
        inference_type: str = "implied",
        confidence: float = 0.5
    ) -> Tuple[EvolutionState, IntentNode]:
        """
        Machine infers something about the intent.
        This needs human validation to reduce uncertainty.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        graph = self.state.intent_graph

        # Create inference node
        inference_node = IntentNode(
            intent_type=self._infer_type(inference_type),
            natural=f"[Inferred] {inference}",
            source="machine",
            human_uncertainty=0.6,  # Human hasn't validated
            machine_uncertainty=1.0 - confidence
        )
        graph.add_node(inference_node)

        # Add to uncertainty points (needs human validation)
        self.state.uncertainty_points.append({
            "node_id": inference_node.id,
            "inference": inference,
            "confidence": confidence,
            "validated": False
        })

        # Record inference
        self.state.machine_inferences.append({
            "timestamp": datetime.now().isoformat(),
            "inference": inference,
            "type": inference_type,
            "confidence": confidence,
            "node_id": inference_node.id
        })

        # Update state
        self.state.clarity_score = self._compute_clarity(graph)
        self.state.total_evolutions += 1

        self._log_evolution("machine_inferred", {
            "inference": inference[:100],
            "confidence": confidence,
            "new_clarity": self.state.clarity_score
        })

        return self.state, inference_node

    def human_validates(
        self,
        node_id: str,
        is_valid: bool,
        correction: Optional[str] = None
    ) -> EvolutionState:
        """
        Human validates (or corrects) a machine inference.
        This is how we close the four-way opacity loop.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        graph = self.state.intent_graph

        if node_id not in graph.nodes:
            raise ValueError(f"Node {node_id} not found")

        node = graph.nodes[node_id]

        if is_valid:
            # Reduce uncertainty - human confirms machine understanding
            node.human_uncertainty = 0.1
            node.machine_uncertainty = max(0.1, node.machine_uncertainty - 0.3)
            node.source = "co-evolved"
            node.natural = node.natural.replace("[Inferred] ", "[Validated] ")
        else:
            # Machine was wrong - need correction
            if correction:
                refined, _ = refine(node, f"Corrected: {correction}", source="human")
                refined.human_uncertainty = 0.2
                refined.machine_uncertainty = 0.3
                graph.nodes[refined.id] = refined
                graph.connect(refined.id, node_id, RelationType.REFINES)

            # Mark original as incorrect
            node.intent_type = IntentType.ANTI_GOAL  # This is what we DON'T mean
            node.natural = f"[Rejected] {node.natural}"

        # Update uncertainty points
        for up in self.state.uncertainty_points:
            if up['node_id'] == node_id:
                up['validated'] = True
                up['was_valid'] = is_valid

        # Update state
        self.state.clarity_score = self._compute_clarity(graph)
        self.state.total_evolutions += 1
        self._advance_phase()

        self._log_evolution("human_validated", {
            "node_id": node_id,
            "is_valid": is_valid,
            "correction": correction,
            "new_clarity": self.state.clarity_score
        })

        return self.state

    def explore_alternatives(self, node_id: str) -> List[IntentNode]:
        """
        Machine explores alternative interpretations.
        Creates multiple nodes for human to evaluate.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        graph = self.state.intent_graph

        if node_id not in graph.nodes:
            raise ValueError(f"Node {node_id} not found")

        node = graph.nodes[node_id]
        alternatives = []

        # Generate interpretations
        interpretations = [
            ("literal", 0.8, "Literal interpretation"),
            ("expanded", 0.6, "Expanded scope interpretation"),
            ("minimal", 0.7, "Minimal viable interpretation"),
            ("contextual", 0.5, "Context-dependent interpretation")
        ]

        for interp_type, confidence, desc in interpretations:
            alt_node = IntentNode(
                intent_type=node.intent_type,
                natural=f"[{interp_type}] {desc}: {node.natural}",
                source="machine",
                derivation_chain=[node_id],
                human_uncertainty=0.7,
                machine_uncertainty=1.0 - confidence
            )
            graph.add_node(alt_node)
            alternatives.append(alt_node)

            # Track as uncertainty point
            self.state.uncertainty_points.append({
                "node_id": alt_node.id,
                "inference": f"{interp_type} interpretation",
                "confidence": confidence,
                "validated": False,
                "parent_id": node_id
            })

        self.state.phase = EvolutionPhase.EXPLORATION

        self._log_evolution("explored_alternatives", {
            "source_node": node_id,
            "num_alternatives": len(alternatives)
        })

        return alternatives

    def synthesize(self) -> IntentGraph:
        """
        Synthesize current understanding into a coherent intent graph.
        This is called when ready to move toward implementation.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        graph = self.state.intent_graph

        # Remove rejected nodes
        rejected = [
            nid for nid, n in graph.nodes.items()
            if "[Rejected]" in n.natural
        ]
        for nid in rejected:
            del graph.nodes[nid]

        # Remove edges to rejected nodes
        graph.edges = [
            e for e in graph.edges
            if e.source_id not in rejected and e.target_id not in rejected
        ]

        # Clear unvalidated uncertainty points
        unvalidated = [
            up['node_id'] for up in self.state.uncertainty_points
            if not up.get('validated')
        ]
        for nid in unvalidated:
            if nid in graph.nodes:
                # Mark as uncertain rather than remove
                graph.nodes[nid].human_uncertainty = 0.8
                graph.nodes[nid].natural = f"[Uncertain] {graph.nodes[nid].natural}"

        self.state.phase = EvolutionPhase.IMPLEMENTATION
        self.state.clarity_score = self._compute_clarity(graph)

        self._log_evolution("synthesized", {
            "remaining_nodes": len(graph.nodes),
            "clarity": self.state.clarity_score
        })

        return graph

    def verify_alignment(self, output: IntentGraph) -> VerificationResult:
        """
        Verify that output aligns with evolved intent.
        """
        if not self.state or not self.state.intent_graph:
            raise ValueError("No active evolution session")

        self.state.phase = EvolutionPhase.VERIFICATION

        # Get trace if available
        trace = None
        if self.trace_chain_id:
            trace = self.tracker.get_chain(self.trace_chain_id)

        result = self.verifier.verify(
            self.state.intent_graph,
            output,
            trace
        )

        self._log_evolution("verified", {
            "status": result.status.value,
            "confidence": result.confidence
        })

        return result

    def complete(self) -> Dict[str, Any]:
        """
        Complete the co-evolution session and return summary.
        """
        if not self.state:
            raise ValueError("No active evolution session")

        # End trace chain
        trace = None
        if self.trace_chain_id:
            trace = self.tracker.end_chain(self.trace_chain_id)

        self.state.phase = EvolutionPhase.INTEGRATION

        summary = {
            "session_id": self.state.id,
            "total_evolutions": self.state.total_evolutions,
            "final_clarity": self.state.clarity_score,
            "human_clarifications": len(self.state.human_clarifications),
            "machine_inferences": len(self.state.machine_inferences),
            "validated_inferences": len([
                up for up in self.state.uncertainty_points
                if up.get('validated') and up.get('was_valid')
            ]),
            "rejected_inferences": len([
                up for up in self.state.uncertainty_points
                if up.get('validated') and not up.get('was_valid')
            ]),
            "remaining_uncertainties": len([
                up for up in self.state.uncertainty_points
                if not up.get('validated')
            ]),
            "evolution_log": self.state.evolution_log,
            "trace": trace.to_dict() if trace else None
        }

        return summary

    def _compute_clarity(self, graph: IntentGraph) -> float:
        """Compute overall clarity score for intent graph."""
        opacity = graph.total_opacity()
        return 1.0 - opacity['total']

    def _infer_type(self, type_hint: str) -> IntentType:
        """Infer intent type from string hint."""
        mapping = {
            "goal": IntentType.GOAL,
            "constraint": IntentType.CONSTRAINT,
            "value": IntentType.VALUE,
            "context": IntentType.CONTEXT,
            "anti": IntentType.ANTI_GOAL,
            "refinement": IntentType.GOAL,
            "implied": IntentType.GOAL,
            "requirement": IntentType.CONSTRAINT
        }
        return mapping.get(type_hint.lower(), IntentType.UNKNOWN)

    def _advance_phase(self):
        """Advance to next phase based on state."""
        if not self.state:
            return

        clarity = self.state.clarity_score
        unvalidated = len([
            up for up in self.state.uncertainty_points
            if not up.get('validated')
        ])

        if self.state.phase == EvolutionPhase.INITIALIZATION:
            self.state.phase = EvolutionPhase.EXPLORATION
        elif self.state.phase == EvolutionPhase.EXPLORATION and clarity > 0.5:
            self.state.phase = EvolutionPhase.REFINEMENT
        elif self.state.phase == EvolutionPhase.REFINEMENT and clarity > 0.7 and unvalidated < 3:
            self.state.phase = EvolutionPhase.IMPLEMENTATION

    def _log_evolution(self, event: str, details: Dict[str, Any]):
        """Log evolution event."""
        if self.state:
            self.state.evolution_log.append({
                "timestamp": datetime.now().isoformat(),
                "event": event,
                "phase": self.state.phase.value,
                "details": details
            })
