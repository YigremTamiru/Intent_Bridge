"""
Structural Matcher

Matches structural elements between intent and output.
This goes beyond embedding similarity to examine
structural correspondence.
"""

from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional, Set, Tuple
from enum import Enum

from core.intent.schema import IntentNode, IntentGraph, IntentType, RelationType


class MatchType(Enum):
    """Types of structural matches."""
    EXACT = "exact"            # Identical structure
    EQUIVALENT = "equivalent"  # Different form, same meaning
    PARTIAL = "partial"        # Some overlap
    DERIVED = "derived"        # Output derived from intent
    NONE = "none"              # No match


@dataclass
class MatchResult:
    """Result of structural matching."""
    match_type: MatchType
    confidence: float = 0.0

    # Matched elements
    intent_elements: List[str] = field(default_factory=list)
    output_elements: List[str] = field(default_factory=list)

    # Match details
    exact_matches: List[Tuple[str, str]] = field(default_factory=list)
    partial_matches: List[Tuple[str, str, float]] = field(default_factory=list)
    unmatched_intent: List[str] = field(default_factory=list)
    unmatched_output: List[str] = field(default_factory=list)

    # Structural analysis
    structure_preserved: bool = False
    relations_preserved: float = 0.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "match_type": self.match_type.value,
            "confidence": self.confidence,
            "exact_matches": self.exact_matches,
            "partial_matches": [(a, b, f"{s:.2f}") for a, b, s in self.partial_matches],
            "unmatched_intent": self.unmatched_intent,
            "unmatched_output": self.unmatched_output,
            "structure_preserved": self.structure_preserved,
            "relations_preserved": self.relations_preserved
        }


class StructuralMatcher:
    """
    Matches structural elements between graphs.
    """

    def __init__(self):
        self.exact_threshold = 0.95
        self.partial_threshold = 0.5

    def match(
        self,
        intent: IntentGraph,
        output: IntentGraph
    ) -> MatchResult:
        """
        Perform structural matching between intent and output graphs.
        """
        result = MatchResult(match_type=MatchType.NONE)

        result.intent_elements = list(intent.nodes.keys())
        result.output_elements = list(output.nodes.keys())

        # Step 1: Find node matches
        node_matches = self._match_nodes(intent, output)
        result.exact_matches = node_matches['exact']
        result.partial_matches = node_matches['partial']
        result.unmatched_intent = node_matches['unmatched_intent']
        result.unmatched_output = node_matches['unmatched_output']

        # Step 2: Check structural preservation
        result.structure_preserved = self._check_structure(intent, output, node_matches)

        # Step 3: Check relation preservation
        result.relations_preserved = self._check_relations(intent, output, node_matches)

        # Step 4: Determine match type
        result = self._determine_match_type(result, intent, output)

        return result

    def _match_nodes(
        self,
        intent: IntentGraph,
        output: IntentGraph
    ) -> Dict[str, Any]:
        """Match individual nodes between graphs."""
        exact = []
        partial = []
        matched_intent: Set[str] = set()
        matched_output: Set[str] = set()

        for intent_id, intent_node in intent.nodes.items():
            best_match = None
            best_score = 0.0

            for output_id, output_node in output.nodes.items():
                if output_id in matched_output:
                    continue

                score = self._node_similarity(intent_node, output_node)

                if score > best_score:
                    best_score = score
                    best_match = output_id

            if best_match:
                if best_score >= self.exact_threshold:
                    exact.append((intent_id, best_match))
                    matched_intent.add(intent_id)
                    matched_output.add(best_match)
                elif best_score >= self.partial_threshold:
                    partial.append((intent_id, best_match, best_score))
                    matched_intent.add(intent_id)
                    matched_output.add(best_match)

        unmatched_intent = [
            intent.nodes[k].natural[:30]
            for k in intent.nodes
            if k not in matched_intent
        ]
        unmatched_output = [
            output.nodes[k].natural[:30]
            for k in output.nodes
            if k not in matched_output
        ]

        return {
            'exact': exact,
            'partial': partial,
            'unmatched_intent': unmatched_intent,
            'unmatched_output': unmatched_output,
            'matched_intent': matched_intent,
            'matched_output': matched_output
        }

    def _node_similarity(
        self,
        intent_node: IntentNode,
        output_node: IntentNode
    ) -> float:
        """Calculate similarity between two nodes."""
        score = 0.0
        factors = 0

        # Type match
        if intent_node.intent_type == output_node.intent_type:
            score += 1.0
        elif intent_node.intent_type == IntentType.UNKNOWN or output_node.intent_type == IntentType.UNKNOWN:
            score += 0.5
        factors += 1

        # Natural language similarity (simplified - word overlap)
        intent_words = set(intent_node.natural.lower().split())
        output_words = set(output_node.natural.lower().split())

        if intent_words and output_words:
            overlap = len(intent_words & output_words)
            total = len(intent_words | output_words)
            word_sim = overlap / total if total > 0 else 0
            score += word_sim
            factors += 1

        # Formal structure match
        if intent_node.formal and output_node.formal:
            if intent_node.formal == output_node.formal:
                score += 1.0
            else:
                # Partial formal match
                common_keys = set(intent_node.formal.keys()) & set(output_node.formal.keys())
                if common_keys:
                    score += len(common_keys) / max(len(intent_node.formal), len(output_node.formal))
            factors += 1

        # Derivation check
        if intent_node.id in output_node.derivation_chain:
            score += 0.5
            factors += 0.5

        return score / factors if factors > 0 else 0.0

    def _check_structure(
        self,
        intent: IntentGraph,
        output: IntentGraph,
        node_matches: Dict[str, Any]
    ) -> bool:
        """Check if graph structure is preserved."""
        if not intent.edges:
            return True

        # Check if matched nodes maintain similar connectivity
        matched_pairs = node_matches['exact'] + [(a, b) for a, b, _ in node_matches['partial']]
        intent_to_output = dict(matched_pairs)

        preserved_edges = 0
        total_edges = len(intent.edges)

        for edge in intent.edges:
            source_match = intent_to_output.get(edge.source_id)
            target_match = intent_to_output.get(edge.target_id)

            if source_match and target_match:
                # Check if similar edge exists in output
                for output_edge in output.edges:
                    if (output_edge.source_id == source_match and
                        output_edge.target_id == target_match):
                        preserved_edges += 1
                        break

        return preserved_edges / total_edges > 0.5 if total_edges > 0 else True

    def _check_relations(
        self,
        intent: IntentGraph,
        output: IntentGraph,
        node_matches: Dict[str, Any]
    ) -> float:
        """Check what fraction of relations are preserved."""
        if not intent.edges:
            return 1.0

        matched_pairs = node_matches['exact'] + [(a, b) for a, b, _ in node_matches['partial']]
        intent_to_output = dict(matched_pairs)

        preserved = 0

        for edge in intent.edges:
            source_match = intent_to_output.get(edge.source_id)
            target_match = intent_to_output.get(edge.target_id)

            if not (source_match and target_match):
                continue

            # Check for matching relation
            for output_edge in output.edges:
                if (output_edge.source_id == source_match and
                    output_edge.target_id == target_match and
                    output_edge.relation == edge.relation):
                    preserved += 1
                    break

        return preserved / len(intent.edges)

    def _determine_match_type(
        self,
        result: MatchResult,
        intent: IntentGraph,
        output: IntentGraph
    ) -> MatchResult:
        """Determine overall match type."""
        total_intent = len(intent.nodes)
        total_exact = len(result.exact_matches)
        total_partial = len(result.partial_matches)

        if total_intent == 0:
            result.match_type = MatchType.EXACT
            result.confidence = 1.0
        elif total_exact == total_intent and result.structure_preserved:
            result.match_type = MatchType.EXACT
            result.confidence = 1.0
        elif total_exact + total_partial == total_intent:
            result.match_type = MatchType.EQUIVALENT
            avg_partial = sum(s for _, _, s in result.partial_matches) / len(result.partial_matches) if result.partial_matches else 1.0
            result.confidence = (total_exact + total_partial * avg_partial) / total_intent
        elif total_exact + total_partial > 0:
            result.match_type = MatchType.PARTIAL
            result.confidence = (total_exact + total_partial * 0.5) / total_intent
        elif result.relations_preserved > 0:
            result.match_type = MatchType.DERIVED
            result.confidence = result.relations_preserved
        else:
            result.match_type = MatchType.NONE
            result.confidence = 0.0

        return result
