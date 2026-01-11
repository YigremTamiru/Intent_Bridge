"""
Shared Substrate

The underlying representational layer where intent lives.
This is the "place" where human and machine meet -
not at the surface of language, but in structured representation.

The substrate provides:
- A common space for intent representation
- Mechanisms for examining intent from both perspectives
- Tools for evolving intent collaboratively
- Verification of alignment at the structural level
"""

from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, field
from uuid import uuid4
from datetime import datetime
from enum import Enum
import json

from ..core.intent.schema import IntentGraph, IntentNode, IntentType, RelationType
from ..core.intent.embedding import IntentEmbedder, IntentEmbedding


class SubstrateLayer(Enum):
    """Layers in the shared substrate."""
    EXPRESSION = "expression"       # Natural language layer
    STRUCTURE = "structure"         # Typed graph layer
    GEOMETRY = "geometry"           # Embedding space layer
    VERIFICATION = "verification"   # Alignment layer


@dataclass
class SubstrateView:
    """
    A view into the substrate from a particular perspective.
    Human and machine can have different views of the same substrate.
    """
    perspective: str  # "human" or "machine"
    layer: SubstrateLayer
    content: Any
    clarity: float = 0.0  # How clear is this view?
    metadata: Dict[str, Any] = field(default_factory=dict)


class SharedSubstrate:
    """
    The shared representational substrate.

    This is where intent exists in a form that can be:
    - Expressed by humans
    - Processed by machines
    - Examined by both
    - Evolved collaboratively

    The key insight: intent doesn't live in language or in weights.
    It lives in a shared structure that both can access.
    """

    def __init__(self, name: str = "substrate"):
        self.id = str(uuid4())
        self.name = name
        self.created = datetime.now().isoformat()

        # The intent graph is the core structure
        self.intent_graph = IntentGraph(name)
        self.embedder = IntentEmbedder()

        # Cached embeddings
        self._embeddings: Dict[str, IntentEmbedding] = {}

        # History of changes
        self.history: List[Dict[str, Any]] = []

    def add_intent(
        self,
        expression: str,
        intent_type: IntentType = IntentType.GOAL,
        source: str = "human",
        formal: Optional[Dict] = None
    ) -> str:
        """
        Add an intent to the substrate.

        Returns the node ID.
        """
        node = IntentNode(
            intent_type=intent_type,
            natural=expression,
            formal=formal,
            source=source,
            human_uncertainty=0.3 if source == "human" else 0.6,
            machine_uncertainty=0.3 if source == "machine" else 0.6
        )

        self.intent_graph.add_node(node)

        # Compute and cache embedding
        self._embeddings[node.id] = self.embedder.embed_node(node)

        # Record history
        self._record_change("add_intent", {
            "node_id": node.id,
            "expression": expression,
            "source": source
        })

        return node.id

    def connect(
        self,
        from_id: str,
        to_id: str,
        relation: RelationType,
        rationale: str = ""
    ):
        """Connect two intents with a relationship."""
        self.intent_graph.connect(from_id, to_id, relation, rationale=rationale)

        self._record_change("connect", {
            "from_id": from_id,
            "to_id": to_id,
            "relation": relation.value
        })

    def get_view(
        self,
        perspective: str,
        layer: SubstrateLayer
    ) -> SubstrateView:
        """
        Get a view of the substrate from a particular perspective and layer.
        """
        if layer == SubstrateLayer.EXPRESSION:
            # Natural language view
            expressions = [
                {
                    "id": n.id,
                    "text": n.natural,
                    "type": n.intent_type.value,
                    "uncertainty": n.human_uncertainty if perspective == "human" else n.machine_uncertainty
                }
                for n in self.intent_graph.nodes.values()
            ]
            clarity = 1.0 - sum(e["uncertainty"] for e in expressions) / len(expressions) if expressions else 1.0

            return SubstrateView(
                perspective=perspective,
                layer=layer,
                content=expressions,
                clarity=clarity
            )

        elif layer == SubstrateLayer.STRUCTURE:
            # Typed graph view
            content = self.intent_graph.to_dict()
            opacity = self.intent_graph.total_opacity()
            clarity = 1.0 - opacity[perspective if perspective in opacity else "total"]

            return SubstrateView(
                perspective=perspective,
                layer=layer,
                content=content,
                clarity=clarity
            )

        elif layer == SubstrateLayer.GEOMETRY:
            # Embedding space view
            self._refresh_embeddings()
            content = {
                node_id: emb.to_dict()
                for node_id, emb in self._embeddings.items()
            }
            avg_clarity = sum(
                (emb.human_clarity if perspective == "human" else emb.machine_clarity)
                for emb in self._embeddings.values()
            ) / len(self._embeddings) if self._embeddings else 0

            return SubstrateView(
                perspective=perspective,
                layer=layer,
                content=content,
                clarity=avg_clarity
            )

        elif layer == SubstrateLayer.VERIFICATION:
            # Alignment verification view
            conflicts = self.intent_graph.get_conflicts()
            uncertainties = self.intent_graph.get_uncertainties()

            content = {
                "conflicts": [
                    {"source": c.source_id, "target": c.target_id, "strength": c.strength}
                    for c in conflicts
                ],
                "uncertainties": [
                    {"id": u.id, "text": u.natural[:50], "human": u.human_uncertainty, "machine": u.machine_uncertainty}
                    for u in uncertainties
                ],
                "total_nodes": len(self.intent_graph.nodes),
                "total_edges": len(self.intent_graph.edges)
            }

            # Clarity is inverse of uncertainty ratio
            uncertainty_ratio = len(uncertainties) / len(self.intent_graph.nodes) if self.intent_graph.nodes else 0
            clarity = 1.0 - uncertainty_ratio

            return SubstrateView(
                perspective=perspective,
                layer=layer,
                content=content,
                clarity=clarity,
                metadata={"conflicts_count": len(conflicts)}
            )

        raise ValueError(f"Unknown layer: {layer}")

    def compare_perspectives(self) -> Dict[str, Any]:
        """
        Compare how intent appears from human vs machine perspective.
        This exposes the opacity gap.
        """
        human_view = self.get_view("human", SubstrateLayer.STRUCTURE)
        machine_view = self.get_view("machine", SubstrateLayer.STRUCTURE)

        human_embeddings = self.get_view("human", SubstrateLayer.GEOMETRY)
        machine_embeddings = self.get_view("machine", SubstrateLayer.GEOMETRY)

        return {
            "human_clarity": human_view.clarity,
            "machine_clarity": machine_view.clarity,
            "clarity_gap": abs(human_view.clarity - machine_view.clarity),
            "human_geometry_clarity": human_embeddings.clarity,
            "machine_geometry_clarity": machine_embeddings.clarity,
            "geometry_gap": abs(human_embeddings.clarity - machine_embeddings.clarity),
            "convergence": 1.0 - (abs(human_view.clarity - machine_view.clarity) + abs(human_embeddings.clarity - machine_embeddings.clarity)) / 2
        }

    def find_alignment_gaps(self) -> List[Dict[str, Any]]:
        """
        Find where human and machine understanding diverge.
        These are the points where co-evolution is needed.
        """
        gaps = []

        for node_id, node in self.intent_graph.nodes.items():
            gap = abs(node.human_uncertainty - node.machine_uncertainty)

            if gap > 0.2:  # Significant divergence
                gaps.append({
                    "node_id": node_id,
                    "expression": node.natural[:50],
                    "human_uncertainty": node.human_uncertainty,
                    "machine_uncertainty": node.machine_uncertainty,
                    "gap": gap,
                    "needs": "human_clarification" if node.human_uncertainty > node.machine_uncertainty else "machine_validation"
                })

        return sorted(gaps, key=lambda x: x["gap"], reverse=True)

    def evolve_toward_alignment(
        self,
        node_id: str,
        evolution_type: str,
        content: str,
        source: str
    ) -> Tuple[str, float]:
        """
        Evolve an intent node toward better alignment.

        Returns: (new_node_id, alignment_improvement)
        """
        if node_id not in self.intent_graph.nodes:
            raise ValueError(f"Node {node_id} not found")

        node = self.intent_graph.nodes[node_id]
        old_gap = abs(node.human_uncertainty - node.machine_uncertainty)

        # Create evolved node
        evolved = IntentNode(
            intent_type=node.intent_type,
            natural=f"{node.natural} [{evolution_type}] {content}",
            formal=node.formal,
            source=source,
            derivation_chain=[node_id] + node.derivation_chain,
            version=node.version + 1
        )

        # Reduce uncertainty based on evolution source
        if source == "human":
            evolved.human_uncertainty = max(0.1, node.human_uncertainty - 0.2)
            evolved.machine_uncertainty = max(0.2, node.machine_uncertainty - 0.1)
        else:
            evolved.machine_uncertainty = max(0.1, node.machine_uncertainty - 0.2)
            evolved.human_uncertainty = max(0.2, node.human_uncertainty - 0.1)

        # Add to graph
        self.intent_graph.add_node(evolved)
        self.intent_graph.connect(evolved.id, node_id, RelationType.REFINES)

        # Update embedding
        self._embeddings[evolved.id] = self.embedder.embed_node(evolved)

        # Calculate improvement
        new_gap = abs(evolved.human_uncertainty - evolved.machine_uncertainty)
        improvement = old_gap - new_gap

        self._record_change("evolve", {
            "original_id": node_id,
            "evolved_id": evolved.id,
            "evolution_type": evolution_type,
            "improvement": improvement
        })

        return evolved.id, improvement

    def get_centroid(self) -> IntentEmbedding:
        """Get the centroid embedding representing the overall intent."""
        return self.embedder.graph_centroid(self.intent_graph)

    def similarity_to(self, other: 'SharedSubstrate') -> float:
        """Compute similarity between two substrates."""
        self_centroid = self.get_centroid()
        other_centroid = other.get_centroid()
        return self_centroid.similarity_to(other_centroid)

    def _refresh_embeddings(self):
        """Refresh cached embeddings."""
        self._embeddings = self.embedder.embed_graph(self.intent_graph)

    def _record_change(self, operation: str, details: Dict[str, Any]):
        """Record a change in history."""
        self.history.append({
            "timestamp": datetime.now().isoformat(),
            "operation": operation,
            "details": details
        })

    def to_dict(self) -> Dict[str, Any]:
        """Export substrate to dictionary."""
        return {
            "id": self.id,
            "name": self.name,
            "created": self.created,
            "intent_graph": self.intent_graph.to_dict(),
            "history_length": len(self.history)
        }

    def to_json(self, indent: int = 2) -> str:
        """Export substrate to JSON."""
        return json.dumps(self.to_dict(), indent=indent)
