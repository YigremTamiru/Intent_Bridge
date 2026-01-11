"""
Intent Embedding

Maps intent structures to geometric representations.
This is where we begin to address the substrate gap -
creating representations that can exist in both human-readable
and machine-processable forms.

The embedding is not just a vector - it's a structured space
where relationships between intents are preserved geometrically.
"""

from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass, field
import math
from .schema import IntentNode, IntentGraph, IntentType, RelationType


@dataclass
class IntentEmbedding:
    """
    A geometric representation of intent.

    Unlike typical embeddings that are opaque vectors,
    this embedding has interpretable dimensions:
    - Specificity: How concrete vs abstract
    - Certainty: How confident vs uncertain
    - Constraint: How constrained vs open
    - Relationality: How connected vs isolated
    """

    # Core interpretable dimensions
    specificity: float = 0.5      # 0 = abstract, 1 = concrete
    certainty: float = 0.5        # 0 = uncertain, 1 = certain
    constraint: float = 0.5       # 0 = open, 1 = constrained
    relationality: float = 0.5   # 0 = isolated, 1 = connected

    # Type-specific dimensions
    goal_strength: float = 0.0
    constraint_strength: float = 0.0
    value_strength: float = 0.0
    context_strength: float = 0.0

    # Opacity dimensions (the four-way opacity)
    human_clarity: float = 0.5    # How clear to human
    machine_clarity: float = 0.5  # How clear to machine

    # Raw vector for operations that need it
    raw_vector: List[float] = field(default_factory=list)

    @property
    def interpretable_vector(self) -> List[float]:
        """The human-interpretable dimensions as a vector."""
        return [
            self.specificity,
            self.certainty,
            self.constraint,
            self.relationality,
            self.goal_strength,
            self.constraint_strength,
            self.value_strength,
            self.context_strength,
            self.human_clarity,
            self.machine_clarity
        ]

    @property
    def opacity_score(self) -> float:
        """Combined opacity - lower is clearer to both parties."""
        return 1.0 - (self.human_clarity + self.machine_clarity) / 2

    def distance_to(self, other: 'IntentEmbedding') -> float:
        """Semantic distance between two intent embeddings."""
        v1 = self.interpretable_vector
        v2 = other.interpretable_vector
        return math.sqrt(sum((a - b) ** 2 for a, b in zip(v1, v2)))

    def similarity_to(self, other: 'IntentEmbedding') -> float:
        """Semantic similarity (1 = identical, 0 = orthogonal)."""
        dist = self.distance_to(other)
        max_dist = math.sqrt(len(self.interpretable_vector))  # Max possible distance
        return 1.0 - (dist / max_dist)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "specificity": self.specificity,
            "certainty": self.certainty,
            "constraint": self.constraint,
            "relationality": self.relationality,
            "goal_strength": self.goal_strength,
            "constraint_strength": self.constraint_strength,
            "value_strength": self.value_strength,
            "context_strength": self.context_strength,
            "human_clarity": self.human_clarity,
            "machine_clarity": self.machine_clarity,
            "opacity_score": self.opacity_score
        }


class IntentEmbedder:
    """
    Creates embeddings from intent structures.

    This is a rule-based embedder for transparency.
    A learned embedder could be substituted, but would
    reintroduce opacity - the tradeoff is explicit.
    """

    def __init__(self, use_learned: bool = False):
        self.use_learned = use_learned

    def embed_node(self, node: IntentNode) -> IntentEmbedding:
        """Create embedding from a single intent node."""

        # Specificity: based on formal structure presence and natural length
        specificity = 0.3
        if node.formal:
            specificity += 0.4
        if len(node.natural) > 100:
            specificity += 0.2
        elif len(node.natural) > 50:
            specificity += 0.1

        # Certainty: inverse of uncertainty
        certainty = 1.0 - (node.human_uncertainty + node.machine_uncertainty) / 2

        # Type-specific strengths
        type_strengths = {
            IntentType.GOAL: (1.0, 0.0, 0.0, 0.0),
            IntentType.CONSTRAINT: (0.0, 1.0, 0.0, 0.0),
            IntentType.VALUE: (0.0, 0.0, 1.0, 0.0),
            IntentType.CONTEXT: (0.0, 0.0, 0.0, 1.0),
            IntentType.ANTI_GOAL: (0.5, 0.5, 0.0, 0.0),
            IntentType.UNKNOWN: (0.25, 0.25, 0.25, 0.25)
        }
        g, c, v, ctx = type_strengths.get(node.intent_type, (0.25, 0.25, 0.25, 0.25))

        # Constraint level based on type and presence of constraints in text
        constraint_keywords = ['must', 'cannot', 'should', 'never', 'always', 'require']
        constraint_level = 0.3
        for kw in constraint_keywords:
            if kw in node.natural.lower():
                constraint_level += 0.1
        constraint_level = min(1.0, constraint_level)

        # Relationality based on derivation chain
        relationality = min(1.0, len(node.derivation_chain) * 0.2 + 0.3)

        # Opacity dimensions - direct from node
        human_clarity = 1.0 - node.human_uncertainty
        machine_clarity = 1.0 - node.machine_uncertainty

        return IntentEmbedding(
            specificity=min(1.0, specificity),
            certainty=certainty,
            constraint=constraint_level,
            relationality=relationality,
            goal_strength=g,
            constraint_strength=c,
            value_strength=v,
            context_strength=ctx,
            human_clarity=human_clarity,
            machine_clarity=machine_clarity
        )

    def embed_graph(self, graph: IntentGraph) -> Dict[str, IntentEmbedding]:
        """Create embeddings for all nodes in a graph."""
        embeddings = {}
        for node_id, node in graph.nodes.items():
            emb = self.embed_node(node)
            # Adjust relationality based on actual edges
            connected_edges = [e for e in graph.edges if e.source_id == node_id or e.target_id == node_id]
            emb.relationality = min(1.0, len(connected_edges) * 0.15 + emb.relationality)
            embeddings[node_id] = emb
        return embeddings

    def graph_centroid(self, graph: IntentGraph) -> IntentEmbedding:
        """Compute the centroid embedding of an intent graph."""
        embeddings = self.embed_graph(graph)
        if not embeddings:
            return IntentEmbedding()

        # Average all dimensions
        n = len(embeddings)
        return IntentEmbedding(
            specificity=sum(e.specificity for e in embeddings.values()) / n,
            certainty=sum(e.certainty for e in embeddings.values()) / n,
            constraint=sum(e.constraint for e in embeddings.values()) / n,
            relationality=sum(e.relationality for e in embeddings.values()) / n,
            goal_strength=sum(e.goal_strength for e in embeddings.values()) / n,
            constraint_strength=sum(e.constraint_strength for e in embeddings.values()) / n,
            value_strength=sum(e.value_strength for e in embeddings.values()) / n,
            context_strength=sum(e.context_strength for e in embeddings.values()) / n,
            human_clarity=sum(e.human_clarity for e in embeddings.values()) / n,
            machine_clarity=sum(e.machine_clarity for e in embeddings.values()) / n
        )


def alignment_score(
    intent_embedding: IntentEmbedding,
    output_embedding: IntentEmbedding
) -> Tuple[float, Dict[str, float]]:
    """
    Compute alignment between intent and output.

    Returns overall score and per-dimension analysis.
    This is structural alignment verification - not statistical.
    """
    dimensions = [
        ('specificity', intent_embedding.specificity, output_embedding.specificity),
        ('certainty', intent_embedding.certainty, output_embedding.certainty),
        ('constraint', intent_embedding.constraint, output_embedding.constraint),
        ('goal_strength', intent_embedding.goal_strength, output_embedding.goal_strength),
        ('constraint_strength', intent_embedding.constraint_strength, output_embedding.constraint_strength),
    ]

    per_dimension = {}
    total_alignment = 0.0

    for name, intent_val, output_val in dimensions:
        # Alignment is high when output matches or exceeds intent
        if intent_val == 0:
            alignment = 1.0  # No intent on this dimension = aligned by default
        else:
            alignment = min(1.0, output_val / intent_val)
        per_dimension[name] = alignment
        total_alignment += alignment

    overall = total_alignment / len(dimensions)

    # Penalty for opacity increase
    intent_opacity = intent_embedding.opacity_score
    output_opacity = output_embedding.opacity_score
    opacity_penalty = max(0, output_opacity - intent_opacity)

    final_score = overall * (1.0 - opacity_penalty)

    per_dimension['opacity_penalty'] = opacity_penalty
    per_dimension['raw_alignment'] = overall
    per_dimension['final_score'] = final_score

    return final_score, per_dimension
