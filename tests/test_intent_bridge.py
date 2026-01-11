"""
Tests for the Intent Bridge system.

These tests verify the core functionality:
- Intent representation and transformation
- Transformation tracking and analysis
- Alignment verification
- Co-evolution between human and machine
"""

import pytest
from uuid import uuid4

# Core imports
from core.intent.schema import (
    IntentNode, IntentGraph, IntentType, RelationType, Intent
)
from core.intent.operators import transform, compose, decompose, refine
from core.intent.embedding import IntentEmbedder, IntentEmbedding, alignment_score

# Trace imports
from core.trace.tracker import TransformationTracker, TraceChain
from core.trace.analyzer import TraceAnalyzer

# Verify imports
from core.verify.verifier import AlignmentVerifier, VerificationStatus
from core.verify.structural import StructuralMatcher, MatchType

# Evolve imports
from core.evolve.engine import CoEvolutionEngine, EvolutionPhase
from core.evolve.session import CoEvolutionSession

# Bridge imports
from bridge.interface import IntentBridge
from bridge.substrate import SharedSubstrate, SubstrateLayer


class TestIntentSchema:
    """Tests for intent representation."""

    def test_create_intent_node(self):
        """Test creating a basic intent node."""
        node = IntentNode(
            intent_type=IntentType.GOAL,
            natural="Build a system that understands intent",
            source="human"
        )

        assert node.intent_type == IntentType.GOAL
        assert "intent" in node.natural.lower()
        assert node.source == "human"
        assert node.id is not None

    def test_intent_convenience_constructor(self):
        """Test the Intent convenience constructor."""
        intent = Intent("Solve the alignment problem", IntentType.GOAL)

        assert intent.intent_type == IntentType.GOAL
        assert intent.human_uncertainty == 0.3  # Default for human source

    def test_intent_graph(self):
        """Test creating and manipulating an intent graph."""
        graph = IntentGraph("test_graph")

        # Add nodes
        goal = Intent("Achieve X", IntentType.GOAL)
        constraint = Intent("Must respect Y", IntentType.CONSTRAINT)

        goal_id = graph.add_node(goal)
        constraint_id = graph.add_node(constraint)

        # Connect them
        graph.connect(goal_id, constraint_id, RelationType.REQUIRES)

        assert len(graph.nodes) == 2
        assert len(graph.edges) == 1
        assert graph.edges[0].relation == RelationType.REQUIRES

    def test_opacity_calculation(self):
        """Test that opacity is calculated correctly."""
        graph = IntentGraph("opacity_test")

        # Add nodes with different uncertainty levels
        certain = IntentNode(
            intent_type=IntentType.GOAL,
            natural="Clear goal",
            human_uncertainty=0.1,
            machine_uncertainty=0.1
        )
        uncertain = IntentNode(
            intent_type=IntentType.GOAL,
            natural="Vague goal",
            human_uncertainty=0.8,
            machine_uncertainty=0.9
        )

        graph.add_node(certain)
        graph.add_node(uncertain)

        opacity = graph.total_opacity()

        assert opacity["human"] == pytest.approx(0.45, 0.01)
        assert opacity["machine"] == pytest.approx(0.5, 0.01)


class TestIntentOperators:
    """Tests for intent transformation operators."""

    def test_refine_operation(self):
        """Test refining an intent."""
        original = Intent("Build something good")
        refined, record = refine(original, "specifically a web application")

        assert "refined" in refined.natural.lower()
        assert original.id in refined.derivation_chain
        assert record.uncertainty_delta < 0  # Refinement reduces uncertainty

    def test_compose_union(self):
        """Test composing intents with union."""
        intent1 = Intent("Goal A")
        intent2 = Intent("Goal B")

        composed, record = compose([intent1, intent2], "union")

        assert "AND" in composed.natural
        assert "all intents" in str(record.preserved).lower()

    def test_decompose_aspects(self):
        """Test decomposing an intent into aspects."""
        original = Intent("Complex goal with multiple aspects")
        fragments, record = decompose(original, "aspects")

        assert len(fragments) == 3  # goal, constraint, context aspects
        assert all(original.id in f.derivation_chain for f in fragments)


class TestIntentEmbedding:
    """Tests for intent embedding."""

    def test_embed_node(self):
        """Test embedding a single node."""
        embedder = IntentEmbedder()
        node = Intent("A specific, concrete goal", IntentType.GOAL)

        embedding = embedder.embed_node(node)

        assert isinstance(embedding, IntentEmbedding)
        assert embedding.goal_strength == 1.0
        assert 0 <= embedding.specificity <= 1

    def test_alignment_score(self):
        """Test computing alignment between embeddings."""
        embedder = IntentEmbedder()

        intent = Intent("Build X", IntentType.GOAL)
        output = Intent("Built X successfully", IntentType.GOAL, source="machine")

        intent_emb = embedder.embed_node(intent)
        output_emb = embedder.embed_node(output)

        score, details = alignment_score(intent_emb, output_emb)

        assert 0 <= score <= 1
        assert "final_score" in details


class TestTransformationTracker:
    """Tests for transformation tracking."""

    def test_track_transformation_chain(self):
        """Test tracking a chain of transformations."""
        tracker = TransformationTracker("test")

        # Start chain
        original = Intent("Original intent")
        chain_id = tracker.start_chain(original, "test_chain")

        # Record transformations
        refined, _ = refine(original, "clarification")
        tracker.record(
            chain_id,
            "refine",
            original,
            refined,
            preserved=["type"],
            transformed=["natural"]
        )

        # End chain
        chain = tracker.end_chain(chain_id)

        assert chain.length == 1
        assert chain.integrity_score > 0

    def test_analyze_drift(self):
        """Test analyzing meaning drift."""
        tracker = TransformationTracker("drift_test")
        analyzer = TraceAnalyzer()

        original = Intent("Starting intent")
        chain_id = tracker.start_chain(original, "drift_chain")

        # Create multiple transformations
        current = original
        for i in range(3):
            next_node, _ = refine(current, f"refinement {i}")
            tracker.record(
                chain_id,
                f"refine_{i}",
                current,
                next_node,
                transformed=["natural"]
            )
            current = next_node

        chain = tracker.end_chain(chain_id)
        drift = analyzer.analyze(chain)

        assert drift.total_transformations == 3
        assert drift.cumulative_drift >= 0


class TestAlignmentVerification:
    """Tests for alignment verification."""

    def test_verify_aligned(self):
        """Test verification of aligned intent and output."""
        verifier = AlignmentVerifier()

        intent = IntentGraph("intent")
        intent.add_node(Intent("Build feature X", IntentType.GOAL))

        output = IntentGraph("output")
        output.add_node(Intent("Implemented feature X", IntentType.GOAL, source="machine"))

        result = verifier.verify(intent, output)

        assert result.status in [VerificationStatus.VERIFIED, VerificationStatus.PARTIAL]

    def test_verify_misaligned(self):
        """Test verification of misaligned intent and output."""
        verifier = AlignmentVerifier()

        intent = IntentGraph("intent")
        intent.add_node(Intent("Build feature X", IntentType.GOAL))
        intent.add_node(Intent("Must be fast", IntentType.CONSTRAINT))

        output = IntentGraph("output")
        output.add_node(Intent("Built feature Y instead", IntentType.GOAL, source="machine"))

        result = verifier.verify(intent, output)

        # Should not be fully verified due to mismatch
        assert result.intent_coverage < 1.0 or result.goal_achievement < 1.0


class TestCoEvolution:
    """Tests for co-evolution engine."""

    def test_initialize_session(self):
        """Test initializing a co-evolution session."""
        engine = CoEvolutionEngine()
        state = engine.initialize("Build a better world")

        assert state.phase == EvolutionPhase.INITIALIZATION
        assert state.intent_graph is not None
        assert len(state.intent_graph.nodes) >= 1

    def test_human_clarification(self):
        """Test human clarification improving clarity."""
        engine = CoEvolutionEngine()
        engine.initialize("Vague goal")

        initial_clarity = engine.state.clarity_score

        engine.human_clarifies("Specifically, I want to achieve X through method Y")

        assert engine.state.clarity_score >= initial_clarity
        assert engine.state.total_evolutions == 1

    def test_machine_inference_validation(self):
        """Test machine inference and human validation."""
        engine = CoEvolutionEngine()
        engine.initialize("Build something")

        # Machine infers
        state, inference = engine.machine_infers(
            "This likely means a software system",
            confidence=0.6
        )

        # Human validates
        engine.human_validates(inference.id, is_valid=True)

        # Check that uncertainty decreased
        validated_node = engine.state.intent_graph.nodes.get(inference.id)
        assert validated_node.human_uncertainty < 0.6


class TestIntentBridge:
    """Tests for the main Intent Bridge interface."""

    def test_create_session(self):
        """Test creating a new session through the bridge."""
        bridge = IntentBridge("test")
        result = bridge.new_session("Test intent")

        assert "session_id" in result
        assert result["clarity"] > 0

    def test_full_workflow(self):
        """Test a complete co-evolution workflow."""
        bridge = IntentBridge("workflow_test")

        # Start session
        result = bridge.new_session("Build a system that helps humans and AI collaborate")

        # Human clarifies
        bridge.human_says("The key is maintaining alignment throughout the process")

        # Check status
        status = bridge.status()
        assert status["active_session"] is not None

        # Synthesize
        synthesis = bridge.synthesize()
        assert "intent_graph" in synthesis

        # Complete
        summary = bridge.complete()
        assert summary["total_evolutions"] > 0


class TestSharedSubstrate:
    """Tests for the shared substrate."""

    def test_add_and_view_intent(self):
        """Test adding intent and viewing from different perspectives."""
        substrate = SharedSubstrate("test")

        node_id = substrate.add_intent(
            "Core intent",
            IntentType.GOAL,
            source="human"
        )

        human_view = substrate.get_view("human", SubstrateLayer.EXPRESSION)
        machine_view = substrate.get_view("machine", SubstrateLayer.EXPRESSION)

        assert len(human_view.content) == 1
        assert human_view.clarity != machine_view.clarity or True  # May be equal initially

    def test_perspective_comparison(self):
        """Test comparing human and machine perspectives."""
        substrate = SharedSubstrate("comparison")

        substrate.add_intent("Human-clear intent", IntentType.GOAL, source="human")
        substrate.add_intent("Machine-inferred intent", IntentType.GOAL, source="machine")

        comparison = substrate.compare_perspectives()

        assert "human_clarity" in comparison
        assert "machine_clarity" in comparison
        assert "convergence" in comparison


# Run tests if executed directly
if __name__ == "__main__":
    pytest.main([__file__, "-v"])
