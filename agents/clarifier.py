"""
Clarifier Agent

An agent specialized in helping clarify human intent.
Works through questions, alternative interpretations,
and structured exploration of the intent space.
"""

from typing import Dict, List, Any, Optional
from .base import BaseAgent, AgentCapability, AgentAction
from ..core.intent.schema import IntentNode, IntentType


class ClarifierAgent(BaseAgent):
    """
    Agent that helps clarify human intent.

    Strategies:
    - Ask clarifying questions about ambiguous points
    - Propose alternative interpretations for validation
    - Identify hidden assumptions
    - Surface implicit constraints
    """

    def __init__(self, name: str = "clarifier"):
        super().__init__(
            name=name,
            capabilities=[
                AgentCapability.CLARIFY,
                AgentCapability.INFER,
                AgentCapability.EXPLORE
            ]
        )

    def process(self, input_data: Any) -> Dict[str, Any]:
        """
        Process input and generate clarification actions.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        # Get current intent state
        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph:
            return {"error": "No active intent to clarify"}

        # Analyze for clarification opportunities
        opportunities = self._find_clarification_opportunities(intent_graph)

        # Generate clarification actions
        actions = []
        for opp in opportunities[:3]:  # Limit to top 3
            action = self._generate_clarification(opp)
            actions.append(action)

        return {
            "opportunities_found": len(opportunities),
            "actions_proposed": actions
        }

    def ask_question(self, about_node_id: str) -> Dict[str, Any]:
        """
        Generate a clarifying question about a specific node.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph or about_node_id not in intent_graph.nodes:
            return {"error": "Node not found"}

        node = intent_graph.nodes[about_node_id]
        question = self._generate_question(node)

        # Record action
        self.record_action(
            capability=AgentCapability.CLARIFY,
            input_state={"node_id": about_node_id, "node_text": node.natural},
            output_state={"question": question},
            rationale="Generated clarifying question to reduce uncertainty",
            confidence=0.7
        )

        return {
            "node_id": about_node_id,
            "question": question,
            "purpose": "Reduce uncertainty about intent"
        }

    def propose_interpretation(self, node_id: str) -> List[Dict[str, Any]]:
        """
        Propose multiple interpretations of an intent for validation.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        result = self.bridge.explore(node_id)

        # Record action
        self.record_action(
            capability=AgentCapability.EXPLORE,
            input_state={"node_id": node_id},
            output_state=result,
            rationale="Explored alternative interpretations for human validation",
            confidence=0.6
        )

        return result.get("alternatives", [])

    def identify_assumptions(self) -> List[Dict[str, Any]]:
        """
        Identify hidden assumptions in the current intent.
        """
        if not self.bridge:
            raise ValueError("Agent not connected to bridge")

        intent_graph = self.bridge.get_intent_graph()
        if not intent_graph:
            return []

        assumptions = []

        for node in intent_graph.nodes.values():
            # Look for implicit assumptions
            implicit = self._detect_implicit_assumptions(node)
            assumptions.extend(implicit)

        # Record action
        self.record_action(
            capability=AgentCapability.INFER,
            input_state={"total_nodes": len(intent_graph.nodes)},
            output_state={"assumptions_found": len(assumptions)},
            rationale="Identified hidden assumptions that may need validation",
            confidence=0.5
        )

        return assumptions

    def _find_clarification_opportunities(self, graph) -> List[Dict[str, Any]]:
        """Find nodes that could benefit from clarification."""
        opportunities = []

        for node_id, node in graph.nodes.items():
            # High uncertainty
            if node.human_uncertainty > 0.4 or node.machine_uncertainty > 0.4:
                opportunities.append({
                    "node_id": node_id,
                    "reason": "high_uncertainty",
                    "score": max(node.human_uncertainty, node.machine_uncertainty)
                })

            # Unknown type
            if node.intent_type == IntentType.UNKNOWN:
                opportunities.append({
                    "node_id": node_id,
                    "reason": "unknown_type",
                    "score": 0.8
                })

            # Short/vague expression
            if len(node.natural) < 20:
                opportunities.append({
                    "node_id": node_id,
                    "reason": "vague_expression",
                    "score": 0.6
                })

        return sorted(opportunities, key=lambda x: x["score"], reverse=True)

    def _generate_clarification(self, opportunity: Dict[str, Any]) -> Dict[str, Any]:
        """Generate a clarification action for an opportunity."""
        reason = opportunity["reason"]

        if reason == "high_uncertainty":
            return {
                "type": "question",
                "node_id": opportunity["node_id"],
                "content": "Could you elaborate on this intent?",
                "purpose": "Reduce uncertainty"
            }
        elif reason == "unknown_type":
            return {
                "type": "classification",
                "node_id": opportunity["node_id"],
                "content": "Is this a goal, constraint, or context?",
                "purpose": "Clarify intent type"
            }
        else:
            return {
                "type": "expansion",
                "node_id": opportunity["node_id"],
                "content": "Could you provide more detail?",
                "purpose": "Expand vague expression"
            }

    def _generate_question(self, node: IntentNode) -> str:
        """Generate a clarifying question for a node."""
        questions = {
            IntentType.GOAL: f"When you say '{node.natural[:30]}...', what specific outcome are you looking for?",
            IntentType.CONSTRAINT: f"Regarding '{node.natural[:30]}...', what happens if this constraint is not met?",
            IntentType.VALUE: f"For '{node.natural[:30]}...', how important is this compared to other aspects?",
            IntentType.CONTEXT: f"About '{node.natural[:30]}...', are there other contextual factors I should know?",
            IntentType.UNKNOWN: f"I want to understand '{node.natural[:30]}...' better - is this something you want to achieve, a constraint, or background context?"
        }

        return questions.get(
            node.intent_type,
            f"Could you tell me more about '{node.natural[:30]}...'?"
        )

    def _detect_implicit_assumptions(self, node: IntentNode) -> List[Dict[str, Any]]:
        """Detect implicit assumptions in a node."""
        assumptions = []

        # Simple heuristic detection (real implementation would be more sophisticated)
        assumption_indicators = [
            ("should", "Assumes a standard or norm exists"),
            ("usually", "Assumes typical behavior"),
            ("obviously", "Assumes shared understanding"),
            ("simply", "Assumes straightforward implementation"),
            ("just", "May underestimate complexity")
        ]

        text_lower = node.natural.lower()
        for indicator, assumption_type in assumption_indicators:
            if indicator in text_lower:
                assumptions.append({
                    "node_id": node.id,
                    "indicator": indicator,
                    "assumption_type": assumption_type,
                    "needs_validation": True
                })

        return assumptions
