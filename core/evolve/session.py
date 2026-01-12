"""
Co-Evolution Session

A higher-level interface for managing co-evolution sessions.
This is the entry point for human-machine collaboration.
"""

from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional
from uuid import uuid4
from datetime import datetime
from enum import Enum
import json

from .engine import CoEvolutionEngine, EvolutionState, EvolutionPhase
from core.intent.schema import IntentNode, IntentGraph


class SessionEventType(Enum):
    """Types of events in a session."""
    CREATED = "created"
    HUMAN_INPUT = "human_input"
    MACHINE_RESPONSE = "machine_response"
    VALIDATION = "validation"
    SYNTHESIS = "synthesis"
    VERIFICATION = "verification"
    COMPLETED = "completed"
    ERROR = "error"


@dataclass
class SessionEvent:
    """A single event in the co-evolution session."""
    id: str = field(default_factory=lambda: str(uuid4()))
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())
    event_type: SessionEventType = SessionEventType.HUMAN_INPUT
    actor: str = "system"  # "human", "machine", "system"
    content: str = ""
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "timestamp": self.timestamp,
            "event_type": self.event_type.value,
            "actor": self.actor,
            "content": self.content,
            "metadata": self.metadata
        }


class CoEvolutionSession:
    """
    A complete co-evolution session between human and machine.

    This provides a conversation-like interface where:
    - Human expresses intent and provides feedback
    - Machine interprets, infers, and proposes
    - Both evolve understanding together
    """

    def __init__(self, name: str = "session"):
        self.id = str(uuid4())
        self.name = name
        self.created = datetime.now().isoformat()
        self.engine = CoEvolutionEngine()
        self.events: List[SessionEvent] = []
        self.is_active = False

    def start(self, initial_intent: str) -> Dict[str, Any]:
        """
        Start the session with initial intent expression.

        Returns the current state and any machine inferences.
        """
        self.is_active = True

        # Record human input
        self._record_event(
            SessionEventType.CREATED,
            "human",
            initial_intent,
            {"is_initial": True}
        )

        # Initialize engine
        state = self.engine.initialize(initial_intent, self.name)

        # Machine generates initial inferences
        inferences = self._generate_initial_inferences(initial_intent)

        # Record machine response
        self._record_event(
            SessionEventType.MACHINE_RESPONSE,
            "machine",
            f"Understood. I've identified {len(inferences)} initial aspects to clarify.",
            {"inferences": [i.natural for i in inferences]}
        )

        return {
            "session_id": self.id,
            "state": state.to_dict(),
            "phase": state.phase.value,
            "inferences": [i.to_dict() for i in inferences],
            "clarity": state.clarity_score,
            "next_action": "Please review the inferences and validate or correct them."
        }

    def human_says(self, message: str, target_node_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Human provides input to the session.

        The system interprets this as clarification, correction, or new information.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        # Record human input
        self._record_event(
            SessionEventType.HUMAN_INPUT,
            "human",
            message,
            {"target_node_id": target_node_id}
        )

        # Process through engine
        state = self.engine.human_clarifies(
            message,
            target_node_id=target_node_id
        )

        # Machine responds with new inferences if appropriate
        response = self._process_human_input(message, state)

        return {
            "state": state.to_dict(),
            "phase": state.phase.value,
            "clarity": state.clarity_score,
            "response": response
        }

    def validate(self, node_id: str, is_valid: bool, correction: Optional[str] = None) -> Dict[str, Any]:
        """
        Human validates a machine inference.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        # Record validation
        self._record_event(
            SessionEventType.VALIDATION,
            "human",
            f"{'Validated' if is_valid else 'Rejected'}: {node_id}",
            {"node_id": node_id, "is_valid": is_valid, "correction": correction}
        )

        # Process through engine
        state = self.engine.human_validates(node_id, is_valid, correction)

        # Generate follow-up if needed
        follow_up = None
        if not is_valid and not correction:
            follow_up = "Could you help me understand what the correct interpretation should be?"

        return {
            "state": state.to_dict(),
            "phase": state.phase.value,
            "clarity": state.clarity_score,
            "follow_up": follow_up
        }

    def explore(self, node_id: str) -> Dict[str, Any]:
        """
        Machine explores alternative interpretations of a node.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        alternatives = self.engine.explore_alternatives(node_id)

        # Record machine response
        self._record_event(
            SessionEventType.MACHINE_RESPONSE,
            "machine",
            f"Generated {len(alternatives)} alternative interpretations",
            {"alternatives": [a.to_dict() for a in alternatives]}
        )

        return {
            "alternatives": [a.to_dict() for a in alternatives],
            "prompt": "Which interpretation best matches your intent? Or provide a correction."
        }

    def synthesize(self) -> Dict[str, Any]:
        """
        Synthesize current understanding into coherent intent.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        self._record_event(
            SessionEventType.SYNTHESIS,
            "system",
            "Synthesizing current understanding",
            {}
        )

        graph = self.engine.synthesize()

        return {
            "intent_graph": graph.to_dict(),
            "clarity": self.engine.state.clarity_score if self.engine.state else 0,
            "ready_for_implementation": self.engine.state.phase == EvolutionPhase.IMPLEMENTATION if self.engine.state else False
        }

    def verify(self, output_description: str) -> Dict[str, Any]:
        """
        Verify alignment between evolved intent and proposed output.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        # Create output graph from description
        from core.intent.schema import Intent, IntentType
        output_graph = IntentGraph("output")
        output_node = Intent(output_description, IntentType.GOAL, source="machine")
        output_graph.add_node(output_node)

        # Verify
        result = self.engine.verify_alignment(output_graph)

        self._record_event(
            SessionEventType.VERIFICATION,
            "system",
            f"Verification: {result.status.value}",
            {"result": result.to_dict()}
        )

        return {
            "verification": result.to_dict(),
            "summary": result.summary
        }

    def complete(self) -> Dict[str, Any]:
        """
        Complete the session and return final summary.
        """
        if not self.is_active:
            raise ValueError("Session is not active")

        self._record_event(
            SessionEventType.COMPLETED,
            "system",
            "Session completed",
            {}
        )

        summary = self.engine.complete()
        summary["events"] = [e.to_dict() for e in self.events]
        summary["session_name"] = self.name

        self.is_active = False

        return summary

    def get_status(self) -> Dict[str, Any]:
        """Get current session status."""
        state = self.engine.state

        return {
            "session_id": self.id,
            "name": self.name,
            "is_active": self.is_active,
            "phase": state.phase.value if state else "not_started",
            "clarity": state.clarity_score if state else 0,
            "total_events": len(self.events),
            "pending_validations": len([
                up for up in (state.uncertainty_points if state else [])
                if not up.get('validated')
            ])
        }

    def _record_event(
        self,
        event_type: SessionEventType,
        actor: str,
        content: str,
        metadata: Dict[str, Any]
    ):
        """Record a session event."""
        event = SessionEvent(
            event_type=event_type,
            actor=actor,
            content=content,
            metadata=metadata
        )
        self.events.append(event)

    def _generate_initial_inferences(self, intent: str) -> List[IntentNode]:
        """Generate initial inferences from core.intent."""
        inferences = []

        # Infer goal
        state, goal_node = self.engine.machine_infers(
            f"Primary goal: {intent}",
            inference_type="goal",
            confidence=0.7
        )
        inferences.append(goal_node)

        # Infer implicit constraints
        state, constraint_node = self.engine.machine_infers(
            f"Implied constraint: Solution should be practical and implementable",
            inference_type="constraint",
            confidence=0.5
        )
        inferences.append(constraint_node)

        # Infer context
        state, context_node = self.engine.machine_infers(
            f"Context: Working within current technical environment",
            inference_type="context",
            confidence=0.6
        )
        inferences.append(context_node)

        return inferences

    def _process_human_input(self, message: str, state: EvolutionState) -> Dict[str, Any]:
        """Process human input and generate appropriate response."""
        response = {
            "acknowledgment": f"I've recorded your clarification.",
            "clarity_delta": state.clarity_score,
            "suggestions": []
        }

        # Check if we should explore alternatives
        if state.clarity_score < 0.5:
            response["suggestions"].append(
                "Would you like me to explore alternative interpretations?"
            )

        # Check for pending validations
        pending = [
            up for up in state.uncertainty_points
            if not up.get('validated')
        ]
        if pending:
            response["pending_validations"] = len(pending)
            response["suggestions"].append(
                f"There are {len(pending)} inferences awaiting your validation."
            )

        # Check if ready for synthesis
        if state.clarity_score > 0.7 and len(pending) == 0:
            response["suggestions"].append(
                "Clarity is high. We could synthesize the intent for implementation."
            )

        self._record_event(
            SessionEventType.MACHINE_RESPONSE,
            "machine",
            response["acknowledgment"],
            response
        )

        return response

    def to_json(self, indent: int = 2) -> str:
        """Export session to JSON."""
        return json.dumps({
            "id": self.id,
            "name": self.name,
            "created": self.created,
            "is_active": self.is_active,
            "events": [e.to_dict() for e in self.events],
            "status": self.get_status()
        }, indent=indent)
