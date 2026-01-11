"""
Intent Bridge Interface

The primary interface for the Intent Bridge system.
This is the entry point for co-architecting between human and machine.

Usage:
    bridge = IntentBridge()
    session = bridge.new_session("Build a system that...")

    # Human clarifies
    session.human_says("The key requirement is...")

    # Machine infers
    session.explore()

    # Iterate until clarity
    result = session.synthesize()
"""

from typing import Dict, List, Any, Optional
from dataclasses import dataclass, field
from uuid import uuid4
from datetime import datetime
import json

from ..core.intent.schema import IntentGraph, IntentNode, IntentType, RelationType
from ..core.intent.embedding import IntentEmbedder, IntentEmbedding
from ..core.trace.tracker import TransformationTracker
from ..core.trace.analyzer import TraceAnalyzer, MeaningDrift
from ..core.verify.verifier import AlignmentVerifier, VerificationResult
from ..core.evolve.session import CoEvolutionSession
from ..core.evolve.engine import EvolutionPhase


@dataclass
class BridgeMetrics:
    """Metrics for the bridge operation."""
    sessions_created: int = 0
    total_evolutions: int = 0
    avg_clarity_achieved: float = 0.0
    successful_verifications: int = 0
    failed_verifications: int = 0


class IntentBridge:
    """
    The Intent Bridge.

    A shared representational layer where:
    - Human intent can be expressed, examined, and evolved
    - Machine understanding can be made visible and validated
    - The four-way opacity can be addressed
    - Alignment can be structurally verified
    """

    def __init__(self, name: str = "intent-bridge"):
        self.name = name
        self.id = str(uuid4())
        self.created = datetime.now().isoformat()

        # Core components
        self.embedder = IntentEmbedder()
        self.tracker = TransformationTracker(name)
        self.analyzer = TraceAnalyzer()
        self.verifier = AlignmentVerifier()

        # Session management
        self.sessions: Dict[str, CoEvolutionSession] = {}
        self.active_session_id: Optional[str] = None

        # Metrics
        self.metrics = BridgeMetrics()

    def new_session(self, initial_intent: str, name: Optional[str] = None) -> Dict[str, Any]:
        """
        Start a new co-evolution session.

        Args:
            initial_intent: The initial expression of intent from human
            name: Optional name for the session

        Returns:
            Session initialization result with state and initial inferences
        """
        session_name = name or f"session_{len(self.sessions)}"
        session = CoEvolutionSession(session_name)

        result = session.start(initial_intent)

        self.sessions[session.id] = session
        self.active_session_id = session.id
        self.metrics.sessions_created += 1

        return result

    def get_session(self, session_id: Optional[str] = None) -> CoEvolutionSession:
        """Get a session by ID or return active session."""
        sid = session_id or self.active_session_id
        if not sid or sid not in self.sessions:
            raise ValueError("No active session")
        return self.sessions[sid]

    # Convenience methods that delegate to active session

    def human_says(self, message: str, **kwargs) -> Dict[str, Any]:
        """Human provides input to the active session."""
        session = self.get_session()
        result = session.human_says(message, **kwargs)
        self.metrics.total_evolutions += 1
        return result

    def validate(self, node_id: str, is_valid: bool, correction: Optional[str] = None) -> Dict[str, Any]:
        """Validate a machine inference in the active session."""
        session = self.get_session()
        return session.validate(node_id, is_valid, correction)

    def explore(self, node_id: Optional[str] = None) -> Dict[str, Any]:
        """Explore alternatives for a node in the active session."""
        session = self.get_session()

        # If no node specified, explore the first pending uncertainty
        if not node_id and session.engine.state:
            pending = [
                up for up in session.engine.state.uncertainty_points
                if not up.get('validated')
            ]
            if pending:
                node_id = pending[0].get('node_id')

        if not node_id:
            return {"error": "No node to explore"}

        return session.explore(node_id)

    def synthesize(self) -> Dict[str, Any]:
        """Synthesize the current understanding."""
        session = self.get_session()
        return session.synthesize()

    def verify(self, output_description: str) -> Dict[str, Any]:
        """Verify alignment with output."""
        session = self.get_session()
        result = session.verify(output_description)

        # Update metrics
        if result.get('verification', {}).get('status') == 'verified':
            self.metrics.successful_verifications += 1
        else:
            self.metrics.failed_verifications += 1

        return result

    def complete(self) -> Dict[str, Any]:
        """Complete the active session."""
        session = self.get_session()
        result = session.complete()

        # Update metrics
        if session.engine.state:
            self._update_avg_clarity(session.engine.state.clarity_score)

        self.active_session_id = None
        return result

    def status(self) -> Dict[str, Any]:
        """Get current bridge and session status."""
        session_status = None
        if self.active_session_id:
            try:
                session = self.get_session()
                session_status = session.get_status()
            except ValueError:
                pass

        return {
            "bridge_id": self.id,
            "bridge_name": self.name,
            "total_sessions": len(self.sessions),
            "active_session": session_status,
            "metrics": {
                "sessions_created": self.metrics.sessions_created,
                "total_evolutions": self.metrics.total_evolutions,
                "avg_clarity": self.metrics.avg_clarity_achieved,
                "successful_verifications": self.metrics.successful_verifications,
                "failed_verifications": self.metrics.failed_verifications
            }
        }

    # Advanced operations

    def analyze_drift(self, session_id: Optional[str] = None) -> MeaningDrift:
        """Analyze meaning drift in a session."""
        session = self.get_session(session_id)

        if not session.engine.trace_chain_id:
            raise ValueError("No trace available for session")

        chain = session.engine.tracker.get_chain(session.engine.trace_chain_id)
        if not chain:
            raise ValueError("Trace chain not found")

        return self.analyzer.analyze(chain)

    def compare_sessions(self, session_id_a: str, session_id_b: str) -> Dict[str, Any]:
        """Compare two sessions for evolution patterns."""
        session_a = self.sessions.get(session_id_a)
        session_b = self.sessions.get(session_id_b)

        if not session_a or not session_b:
            raise ValueError("One or both sessions not found")

        # Compare states
        state_a = session_a.engine.state
        state_b = session_b.engine.state

        if not state_a or not state_b:
            raise ValueError("Sessions don't have states")

        return {
            "session_a": {
                "id": session_id_a,
                "clarity": state_a.clarity_score,
                "evolutions": state_a.total_evolutions,
                "phase": state_a.phase.value
            },
            "session_b": {
                "id": session_id_b,
                "clarity": state_b.clarity_score,
                "evolutions": state_b.total_evolutions,
                "phase": state_b.phase.value
            },
            "comparison": {
                "clearer_session": session_id_a if state_a.clarity_score > state_b.clarity_score else session_id_b,
                "more_evolved": session_id_a if state_a.total_evolutions > state_b.total_evolutions else session_id_b,
                "clarity_difference": abs(state_a.clarity_score - state_b.clarity_score)
            }
        }

    def export_session(self, session_id: Optional[str] = None) -> str:
        """Export a session to JSON."""
        session = self.get_session(session_id)
        return session.to_json()

    def get_pending_validations(self) -> List[Dict[str, Any]]:
        """Get all pending validations in active session."""
        session = self.get_session()
        state = session.engine.state

        if not state:
            return []

        return [
            up for up in state.uncertainty_points
            if not up.get('validated')
        ]

    def get_intent_graph(self) -> Optional[IntentGraph]:
        """Get the current intent graph from active session."""
        session = self.get_session()
        if session.engine.state:
            return session.engine.state.intent_graph
        return None

    def visualize_intent(self) -> str:
        """Get a text visualization of current intent."""
        graph = self.get_intent_graph()
        if not graph:
            return "No intent graph available"

        lines = [f"Intent Graph: {graph.name}", "=" * 40, ""]

        # Nodes
        lines.append("Nodes:")
        for node_id, node in graph.nodes.items():
            uncertainty = max(node.human_uncertainty, node.machine_uncertainty)
            certainty_marker = "✓" if uncertainty < 0.3 else "?" if uncertainty < 0.6 else "!"
            lines.append(f"  [{certainty_marker}] {node.intent_type.value}: {node.natural[:60]}...")

        # Edges
        if graph.edges:
            lines.append("")
            lines.append("Relations:")
            for edge in graph.edges:
                source = graph.nodes.get(edge.source_id)
                target = graph.nodes.get(edge.target_id)
                if source and target:
                    lines.append(f"  {source.natural[:20]}... --{edge.relation.value}--> {target.natural[:20]}...")

        # Opacity
        opacity = graph.total_opacity()
        lines.append("")
        lines.append(f"Total Opacity: {opacity['total']:.2f}")
        lines.append(f"  Human uncertainty: {opacity['human']:.2f}")
        lines.append(f"  Machine uncertainty: {opacity['machine']:.2f}")

        return "\n".join(lines)

    def _update_avg_clarity(self, new_clarity: float):
        """Update average clarity metric."""
        n = self.metrics.sessions_created
        if n <= 1:
            self.metrics.avg_clarity_achieved = new_clarity
        else:
            # Rolling average
            self.metrics.avg_clarity_achieved = (
                (self.metrics.avg_clarity_achieved * (n - 1) + new_clarity) / n
            )


# Convenience function for quick start
def create_bridge(name: str = "default") -> IntentBridge:
    """Create a new Intent Bridge instance."""
    return IntentBridge(name)
