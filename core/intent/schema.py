"""
Intent Schema

The structural representation of intent.
Not what is said, but what is meant.
Not the specification, but the purpose behind it.

An Intent is a directed graph where:
- Nodes represent intent fragments (goals, constraints, values, context)
- Edges represent relationships (requires, conflicts, supports, derives)
- The whole represents meaning that survives transformation
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set, Any
from enum import Enum
from uuid import uuid4
import json


class IntentType(Enum):
    """The nature of an intent fragment."""
    GOAL = "goal"              # What should be achieved
    CONSTRAINT = "constraint"  # What must be respected
    VALUE = "value"            # What matters (priority, importance)
    CONTEXT = "context"        # What surrounds (assumptions, environment)
    ANTI_GOAL = "anti_goal"    # What must be avoided
    UNKNOWN = "unknown"        # Intent not yet clarified (four-way opacity)


class RelationType(Enum):
    """How intent fragments relate."""
    REQUIRES = "requires"      # A needs B to be fulfilled
    CONFLICTS = "conflicts"    # A and B cannot both be satisfied
    SUPPORTS = "supports"      # A makes B easier/more likely
    DERIVES = "derives"        # A is derived from B (traceable origin)
    REFINES = "refines"        # A is a more specific version of B
    OPPOSES = "opposes"        # A works against B
    UNCERTAIN = "uncertain"    # Relationship exists but unclear


@dataclass
class IntentNode:
    """
    A single fragment of intent.

    This is not a task. Not a requirement.
    It's a piece of meaning that needs to survive transformation.
    """
    id: str = field(default_factory=lambda: str(uuid4()))
    intent_type: IntentType = IntentType.UNKNOWN

    # The content - multiple representations for bridging opacity
    natural: str = ""                          # Human-readable expression
    formal: Optional[Dict[str, Any]] = None    # Machine-readable structure
    embedding: Optional[List[float]] = None    # Vector representation

    # Opacity tracking - what we don't know
    human_uncertainty: float = 0.0    # How uncertain is the human about this?
    machine_uncertainty: float = 0.0  # How uncertain is the machine's interpretation?

    # Provenance - where did this come from?
    source: str = "unknown"           # "human", "machine", "co-evolved"
    derivation_chain: List[str] = field(default_factory=list)  # IDs of parent intents

    # Evolution tracking
    version: int = 1
    previous_versions: List[Dict] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "intent_type": self.intent_type.value,
            "natural": self.natural,
            "formal": self.formal,
            "human_uncertainty": self.human_uncertainty,
            "machine_uncertainty": self.machine_uncertainty,
            "source": self.source,
            "derivation_chain": self.derivation_chain,
            "version": self.version
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> IntentNode:
        return cls(
            id=data.get("id", str(uuid4())),
            intent_type=IntentType(data.get("intent_type", "unknown")),
            natural=data.get("natural", ""),
            formal=data.get("formal"),
            human_uncertainty=data.get("human_uncertainty", 0.0),
            machine_uncertainty=data.get("machine_uncertainty", 0.0),
            source=data.get("source", "unknown"),
            derivation_chain=data.get("derivation_chain", []),
            version=data.get("version", 1)
        )

    def evolve(self, **updates) -> IntentNode:
        """Create evolved version, preserving history."""
        self.previous_versions.append(self.to_dict())
        for key, value in updates.items():
            if hasattr(self, key):
                setattr(self, key, value)
        self.version += 1
        self.source = "co-evolved"
        return self


@dataclass
class IntentEdge:
    """A relationship between intent fragments."""
    source_id: str
    target_id: str
    relation: RelationType
    strength: float = 1.0           # How strong is this relationship?
    confidence: float = 1.0         # How confident are we it exists?
    rationale: str = ""             # Why does this relationship exist?

    def to_dict(self) -> Dict[str, Any]:
        return {
            "source_id": self.source_id,
            "target_id": self.target_id,
            "relation": self.relation.value,
            "strength": self.strength,
            "confidence": self.confidence,
            "rationale": self.rationale
        }


class IntentGraph:
    """
    The complete intent structure.

    A graph that represents not just what is wanted,
    but the relationships, tensions, and uncertainties
    in that wanting.
    """

    def __init__(self, name: str = "unnamed"):
        self.name = name
        self.id = str(uuid4())
        self.nodes: Dict[str, IntentNode] = {}
        self.edges: List[IntentEdge] = []
        self.metadata: Dict[str, Any] = {
            "created_by": "co-architects",
            "version": 1,
            "evolution_history": []
        }

    def add_node(self, node: IntentNode) -> str:
        """Add an intent fragment to the graph."""
        self.nodes[node.id] = node
        return node.id

    def add_edge(self, edge: IntentEdge) -> None:
        """Connect two intent fragments."""
        if edge.source_id not in self.nodes or edge.target_id not in self.nodes:
            raise ValueError("Both nodes must exist in graph")
        self.edges.append(edge)

    def connect(
        self,
        source_id: str,
        target_id: str,
        relation: RelationType,
        strength: float = 1.0,
        rationale: str = ""
    ) -> None:
        """Convenience method to connect nodes."""
        self.add_edge(IntentEdge(
            source_id=source_id,
            target_id=target_id,
            relation=relation,
            strength=strength,
            rationale=rationale
        ))

    def get_conflicts(self) -> List[IntentEdge]:
        """Find all conflicting intents - critical for alignment."""
        return [e for e in self.edges if e.relation == RelationType.CONFLICTS]

    def get_uncertainties(self) -> List[IntentNode]:
        """Find all uncertain intent fragments - where opacity lives."""
        return [
            n for n in self.nodes.values()
            if n.human_uncertainty > 0.5 or n.machine_uncertainty > 0.5
        ]

    def get_derivation_path(self, node_id: str) -> List[IntentNode]:
        """Trace where an intent came from - for alignment verification."""
        node = self.nodes.get(node_id)
        if not node:
            return []

        path = [node]
        for parent_id in node.derivation_chain:
            if parent_id in self.nodes:
                path.extend(self.get_derivation_path(parent_id))
        return path

    def total_opacity(self) -> Dict[str, float]:
        """Measure the four-way opacity in this intent structure."""
        if not self.nodes:
            return {"human": 0.0, "machine": 0.0, "total": 0.0}

        human_opacity = sum(n.human_uncertainty for n in self.nodes.values()) / len(self.nodes)
        machine_opacity = sum(n.machine_uncertainty for n in self.nodes.values()) / len(self.nodes)

        return {
            "human": human_opacity,
            "machine": machine_opacity,
            "total": (human_opacity + machine_opacity) / 2
        }

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "id": self.id,
            "nodes": {k: v.to_dict() for k, v in self.nodes.items()},
            "edges": [e.to_dict() for e in self.edges],
            "metadata": self.metadata
        }

    def to_json(self, indent: int = 2) -> str:
        return json.dumps(self.to_dict(), indent=indent)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> IntentGraph:
        graph = cls(name=data.get("name", "unnamed"))
        graph.id = data.get("id", str(uuid4()))
        graph.metadata = data.get("metadata", {})

        for node_data in data.get("nodes", {}).values():
            graph.add_node(IntentNode.from_dict(node_data))

        for edge_data in data.get("edges", []):
            graph.add_edge(IntentEdge(
                source_id=edge_data["source_id"],
                target_id=edge_data["target_id"],
                relation=RelationType(edge_data["relation"]),
                strength=edge_data.get("strength", 1.0),
                confidence=edge_data.get("confidence", 1.0),
                rationale=edge_data.get("rationale", "")
            ))

        return graph


# Convenience constructors

def Intent(
    natural: str,
    intent_type: IntentType = IntentType.GOAL,
    formal: Optional[Dict] = None,
    source: str = "human"
) -> IntentNode:
    """Create a single intent fragment."""
    return IntentNode(
        intent_type=intent_type,
        natural=natural,
        formal=formal,
        source=source,
        human_uncertainty=0.3 if source == "human" else 0.0,
        machine_uncertainty=0.3 if source == "machine" else 0.0
    )
