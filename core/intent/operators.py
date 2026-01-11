"""
Intent Operators

Operations that transform intent while tracking what is preserved and what is lost.
This is where we address the formalization trap - every transformation is explicit
about what survives and what doesn't.
"""

from typing import List, Optional, Callable, Dict, Any
from .schema import IntentNode, IntentGraph, IntentType, RelationType
from uuid import uuid4


class TransformationRecord:
    """
    Records what happens during a transformation.
    This is how we track meaning through layers.
    """

    def __init__(self, operation: str):
        self.id = str(uuid4())
        self.operation = operation
        self.input_ids: List[str] = []
        self.output_ids: List[str] = []
        self.preserved: List[str] = []   # What aspects were preserved
        self.lost: List[str] = []        # What aspects were lost (the formalization trap)
        self.transformed: List[str] = [] # What aspects changed form
        self.uncertainty_delta: float = 0.0  # Did we gain or lose clarity?

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "operation": self.operation,
            "input_ids": self.input_ids,
            "output_ids": self.output_ids,
            "preserved": self.preserved,
            "lost": self.lost,
            "transformed": self.transformed,
            "uncertainty_delta": self.uncertainty_delta
        }


def transform(
    node: IntentNode,
    transformer: Callable[[IntentNode], IntentNode],
    description: str = "transform"
) -> tuple[IntentNode, TransformationRecord]:
    """
    Transform an intent node while recording what changes.

    Returns both the new node and a record of the transformation.
    This is essential - we never transform without tracking.
    """
    record = TransformationRecord(description)
    record.input_ids = [node.id]

    # Capture pre-transform state
    pre_state = node.to_dict()

    # Apply transformation
    new_node = transformer(node)
    new_node.derivation_chain = [node.id] + node.derivation_chain
    new_node.source = "co-evolved"

    record.output_ids = [new_node.id]

    # Analyze what changed
    post_state = new_node.to_dict()

    for key in pre_state:
        if key in ['id', 'version', 'derivation_chain', 'previous_versions']:
            continue
        pre_val = pre_state.get(key)
        post_val = post_state.get(key)

        if pre_val == post_val:
            record.preserved.append(key)
        elif post_val is None or post_val == "" or post_val == []:
            record.lost.append(key)
        else:
            record.transformed.append(key)

    # Track uncertainty change
    pre_uncertainty = pre_state.get('human_uncertainty', 0) + pre_state.get('machine_uncertainty', 0)
    post_uncertainty = post_state.get('human_uncertainty', 0) + post_state.get('machine_uncertainty', 0)
    record.uncertainty_delta = post_uncertainty - pre_uncertainty

    return new_node, record


def compose(
    nodes: List[IntentNode],
    composition_type: str = "union"
) -> tuple[IntentNode, TransformationRecord]:
    """
    Compose multiple intent fragments into one.

    composition_type:
    - "union": All intents are preserved (may conflict)
    - "intersection": Only common intent survives
    - "synthesis": Attempt to resolve into unified intent (may lose nuance)
    """
    record = TransformationRecord(f"compose:{composition_type}")
    record.input_ids = [n.id for n in nodes]

    if not nodes:
        empty = IntentNode(intent_type=IntentType.UNKNOWN)
        record.output_ids = [empty.id]
        record.lost = ["all - no input"]
        return empty, record

    if len(nodes) == 1:
        record.output_ids = [nodes[0].id]
        record.preserved = ["all - single input"]
        return nodes[0], record

    # Create composed node
    composed = IntentNode(
        intent_type=nodes[0].intent_type,  # Inherit type from first
        source="co-evolved",
        derivation_chain=[n.id for n in nodes]
    )

    if composition_type == "union":
        # Concatenate natural language representations
        composed.natural = " AND ".join(n.natural for n in nodes if n.natural)
        composed.human_uncertainty = max(n.human_uncertainty for n in nodes)
        composed.machine_uncertainty = max(n.machine_uncertainty for n in nodes)
        record.preserved = ["all intents (as union)"]
        record.transformed = ["structure (linearized)"]

    elif composition_type == "intersection":
        # Find common elements (simplified - real implementation would be semantic)
        words = [set(n.natural.lower().split()) for n in nodes]
        common = set.intersection(*words) if words else set()
        composed.natural = " ".join(common)
        composed.human_uncertainty = min(n.human_uncertainty for n in nodes)
        composed.machine_uncertainty = sum(n.machine_uncertainty for n in nodes) / len(nodes)
        record.preserved = ["common intent"]
        record.lost = ["unique intents per fragment"]

    elif composition_type == "synthesis":
        # Attempt synthesis (placeholder - real implementation needs deeper logic)
        composed.natural = f"Synthesis of {len(nodes)} intents: {nodes[0].natural}..."
        composed.human_uncertainty = sum(n.human_uncertainty for n in nodes) / len(nodes)
        composed.machine_uncertainty = 0.5  # Synthesis introduces machine uncertainty
        record.preserved = ["essence (attempted)"]
        record.lost = ["individual nuances"]
        record.transformed = ["structure (synthesized)"]

    record.output_ids = [composed.id]
    return composed, record


def decompose(
    node: IntentNode,
    decomposition_strategy: str = "aspects"
) -> tuple[List[IntentNode], TransformationRecord]:
    """
    Break a complex intent into simpler fragments.

    decomposition_strategy:
    - "aspects": Split by different aspects (goal, constraint, context)
    - "hierarchy": Split into high-level and details
    - "alternatives": Split into different interpretations
    """
    record = TransformationRecord(f"decompose:{decomposition_strategy}")
    record.input_ids = [node.id]

    fragments = []

    if decomposition_strategy == "aspects":
        # Create fragments for different intent types
        for intent_type in [IntentType.GOAL, IntentType.CONSTRAINT, IntentType.CONTEXT]:
            fragment = IntentNode(
                intent_type=intent_type,
                natural=f"{intent_type.value} aspect of: {node.natural}",
                source="co-evolved",
                derivation_chain=[node.id],
                human_uncertainty=node.human_uncertainty + 0.1,  # Decomposition adds uncertainty
                machine_uncertainty=node.machine_uncertainty + 0.1
            )
            fragments.append(fragment)
        record.transformed = ["single intent -> aspect fragments"]
        record.preserved = ["semantic content"]
        record.lost = ["unified structure"]

    elif decomposition_strategy == "hierarchy":
        # High-level and detail
        high_level = IntentNode(
            intent_type=node.intent_type,
            natural=f"High-level: {node.natural[:50]}...",
            source="co-evolved",
            derivation_chain=[node.id],
            human_uncertainty=node.human_uncertainty,
            machine_uncertainty=node.machine_uncertainty + 0.2
        )
        detail = IntentNode(
            intent_type=node.intent_type,
            natural=f"Details: {node.natural}",
            source="co-evolved",
            derivation_chain=[node.id],
            human_uncertainty=node.human_uncertainty + 0.1,
            machine_uncertainty=node.machine_uncertainty
        )
        fragments = [high_level, detail]
        record.transformed = ["single intent -> hierarchy"]
        record.preserved = ["content at different levels"]

    elif decomposition_strategy == "alternatives":
        # Different interpretations - acknowledging machine opacity
        for i, interpretation in enumerate(["literal", "implied", "contextual"]):
            fragment = IntentNode(
                intent_type=node.intent_type,
                natural=f"{interpretation} interpretation: {node.natural}",
                source="machine",  # Machine generating alternatives
                derivation_chain=[node.id],
                human_uncertainty=0.5,  # Human hasn't validated
                machine_uncertainty=0.3 + (i * 0.1)  # Increasing uncertainty for less literal
            )
            fragments.append(fragment)
        record.transformed = ["single intent -> interpretations"]
        record.lost = ["certainty of meaning"]
        record.uncertainty_delta = 0.3

    record.output_ids = [f.id for f in fragments]
    return fragments, record


def refine(
    node: IntentNode,
    refinement: str,
    source: str = "co-evolved"
) -> tuple[IntentNode, TransformationRecord]:
    """
    Refine an intent with additional specification.
    The co-evolution operation - human and machine clarifying together.
    """
    record = TransformationRecord("refine")
    record.input_ids = [node.id]

    refined = IntentNode(
        intent_type=node.intent_type,
        natural=f"{node.natural} [refined: {refinement}]",
        formal=node.formal,
        source=source,
        derivation_chain=[node.id] + node.derivation_chain,
        human_uncertainty=node.human_uncertainty * 0.8 if source == "human" else node.human_uncertainty,
        machine_uncertainty=node.machine_uncertainty * 0.8 if source == "machine" else node.machine_uncertainty
    )

    record.output_ids = [refined.id]
    record.preserved = ["original intent"]
    record.transformed = ["specificity increased"]
    record.uncertainty_delta = -0.2  # Refinement reduces uncertainty

    return refined, record
