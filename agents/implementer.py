"""
Implementer Agent

An agent specialized in transforming intent into implementation.
Works through the bridge to maintain alignment throughout
the implementation process.
"""

from typing import Dict, List, Any, Optional
from .base import BaseAgent, AgentCapability, AgentAction
from ..core.intent.schema import IntentGraph, IntentNode, IntentType
from ..core.verify.verifier import VerificationStatus


class ImplementerAgent(BaseAgent):
    """
    Agent that transforms intent into implementation.

    Key principles:
    - Never implement without verified understanding
    - Track alignment at each step
    - Surface implementation decisions for validation
    - Maintain traceability from output to intent
    """

    def __init__(self, name: str = "implementer"):
        super().__init__(
            name=name,
            capabilities=[
                AgentCapability.IMPLEMENT,
                AgentCapability.VERIFY,
                AgentCapability.INFER
            ]
        )
        self.implementation_steps: List[Dict[str, Any]] = []

    def process(self, input_data: Any) -> Dict[str, Any]:
        """
        Process input and generate implementation plan.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        # Check if ready for implementation
        readiness = self._check_readiness()
        if not readiness["ready"]:
            return {
                "status": "not_ready",
                "blockers": readiness["blockers"],
                "suggestion": "Address blockers before implementation"
            }

        # Generate implementation plan
        plan = self._generate_plan()

        return {
            "status": "ready",
            "plan": plan,
            "requires_approval": True
        }

    def propose_implementation(self, intent_node_id: str) -> Dict[str, Any]:
        """
        Propose an implementation for a specific intent.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph or intent_node_id not in intent_graph.nodes:
            return {"error": "Intent node not found"}

        node = intent_graph.nodes[intent_node_id]

        # Generate implementation proposal
        proposal = self._generate_proposal(node)

        # Record action
        self.record_action(
            capability=AgentCapability.IMPLEMENT,
            input_state={"intent": node.natural, "intent_id": intent_node_id},
            output_state={"proposal": proposal},
            rationale="Generated implementation proposal for intent",
            confidence=proposal.get("confidence", 0.5)
        )

        return proposal

    def verify_implementation(self, implementation_description: str) -> Dict[str, Any]:
        """
        Verify that an implementation aligns with intent.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        result = self.bridge.verify(implementation_description)

        # Record action
        self.record_action(
            capability=AgentCapability.VERIFY,
            input_state={"implementation": implementation_description},
            output_state=result,
            rationale="Verified alignment between implementation and intent",
            confidence=result.get("verification", {}).get("confidence", 0)
        )

        return result

    def record_implementation_step(
        self,
        description: str,
        related_intent_ids: List[str],
        output: Any
    ) -> Dict[str, Any]:
        """
        Record an implementation step with traceability.
        """
        step = {
            "step_number": len(self.implementation_steps) + 1,
            "description": description,
            "related_intents": related_intent_ids,
            "output": output,
            "verified": False
        }

        self.implementation_steps.append(step)

        # Verify this step
        verification = self.verify_implementation(description)
        step["verified"] = verification.get("verification", {}).get("status") == "verified"
        step["verification_result"] = verification

        return step

    def get_traceability_report(self) -> Dict[str, Any]:
        """
        Generate a traceability report showing how implementation
        maps to intent.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph:
            return {"error": "No intent graph available"}

        # Map intents to implementation steps
        traceability = {}

        for node_id, node in intent_graph.nodes.items():
            related_steps = [
                step for step in self.implementation_steps
                if node_id in step.get("related_intents", [])
            ]

            traceability[node_id] = {
                "intent": node.natural[:50],
                "implemented_in_steps": [s["step_number"] for s in related_steps],
                "coverage": len(related_steps) > 0
            }

        # Calculate overall coverage
        covered = sum(1 for t in traceability.values() if t["coverage"])
        total = len(traceability)

        return {
            "traceability": traceability,
            "coverage": covered / total if total > 0 else 0,
            "uncovered_intents": [
                k for k, v in traceability.items() if not v["coverage"]
            ]
        }

    def _check_readiness(self) -> Dict[str, Any]:
        """Check if we're ready to implement."""
        blockers = []

        # Check session status
        status = self.bridge.status()
        session = status.get("active_session")

        if not session:
            blockers.append("No active session")
            return {"ready": False, "blockers": blockers}

        # Check clarity
        clarity = session.get("clarity", 0)
        if clarity < 0.6:
            blockers.append(f"Clarity too low ({clarity:.1%}). Need more clarification.")

        # Check pending validations
        pending = session.get("pending_validations", 0)
        if pending > 2:
            blockers.append(f"{pending} inferences pending validation")

        # Check phase
        phase = session.get("phase", "")
        if phase not in ["implementation", "verification"]:
            blockers.append(f"Not in implementation phase (current: {phase})")

        return {
            "ready": len(blockers) == 0,
            "blockers": blockers,
            "clarity": clarity,
            "phase": phase
        }

    def _generate_plan(self) -> List[Dict[str, Any]]:
        """Generate an implementation plan from intent."""
        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph:
            return []

        plan = []

        # Group intents by type
        goals = [n for n in intent_graph.nodes.values() if n.intent_type == IntentType.GOAL]
        constraints = [n for n in intent_graph.nodes.values() if n.intent_type == IntentType.CONSTRAINT]

        # Create plan steps for each goal
        for i, goal in enumerate(goals):
            step = {
                "step": i + 1,
                "intent_id": goal.id,
                "objective": goal.natural,
                "type": "implement_goal",
                "applicable_constraints": [
                    c.id for c in constraints
                ],
                "estimated_confidence": 1.0 - goal.machine_uncertainty
            }
            plan.append(step)

        # Add verification step
        plan.append({
            "step": len(plan) + 1,
            "intent_id": None,
            "objective": "Verify complete implementation against all intents",
            "type": "verify_all",
            "applicable_constraints": [],
            "estimated_confidence": 0.8
        })

        return plan

    def _generate_proposal(self, node: IntentNode) -> Dict[str, Any]:
        """Generate implementation proposal for an intent node."""
        # This is a simplified proposal generator
        # Real implementation would be more sophisticated

        proposal = {
            "intent_id": node.id,
            "intent_text": node.natural,
            "proposed_approach": f"Implementation approach for: {node.natural[:50]}...",
            "considerations": [],
            "risks": [],
            "confidence": 1.0 - node.machine_uncertainty
        }

        # Add considerations based on intent type
        if node.intent_type == IntentType.GOAL:
            proposal["considerations"].append("Focus on achieving the specified outcome")
        elif node.intent_type == IntentType.CONSTRAINT:
            proposal["considerations"].append("This is a constraint - implementation must not violate")
            proposal["risks"].append("Risk of constraint violation if not carefully implemented")

        # Flag low confidence
        if proposal["confidence"] < 0.5:
            proposal["risks"].append("Low confidence - recommend clarification before implementation")

        return proposal
