# Intent Design Patterns

**Reusable Solutions for Intent-Aware Systems**

---

## Introduction

These patterns capture proven approaches for building systems that understand, preserve, and verify human intent. Like classic design patterns, they are named solutions to recurring problems—adapted for the unique challenges of human-machine alignment.

---

## Pattern Categories

1. **Capture Patterns**: How to capture intent
2. **Representation Patterns**: How to represent intent
3. **Transformation Patterns**: How to transform intent safely
4. **Verification Patterns**: How to verify alignment
5. **Evolution Patterns**: How to refine intent over time
6. **Transparency Patterns**: How to make reasoning visible

---

## Capture Patterns

### Pattern 1: The Intent Funnel

**Problem**: Users express intent incompletely. Raw input lacks structure.

**Solution**: Guide users through progressive refinement, from broad to specific.

```
┌─────────────────────────────────┐
│     Broad Expression            │  "Make it better"
├─────────────────────────────────┤
│   Clarifying Questions          │  "Better in what way?"
├─────────────────────────────────┤
│ Structured Intent Representation │  goal: performance
│                                 │  metric: response_time
│                                 │  target: < 100ms
└─────────────────────────────────┘
```

**Implementation**:
```python
class IntentFunnel:
    def capture(self, raw_input):
        # Stage 1: Initial capture
        intent = self.initial_parse(raw_input)

        # Stage 2: Identify gaps
        gaps = self.identify_gaps(intent)

        # Stage 3: Progressive refinement
        while gaps:
            question = self.generate_question(gaps[0])
            answer = self.ask_user(question)
            intent = self.refine(intent, answer)
            gaps = self.identify_gaps(intent)

        return intent
```

**When to Use**: Initial intent capture from natural language.

---

### Pattern 2: The Context Anchor

**Problem**: Intent without context is ambiguous.

**Solution**: Automatically attach relevant context to captured intent.

```
Raw Intent: "Delete it"

Contextual Intent:
  action: delete
  target: file "report.pdf"
  location: /home/user/documents
  user: alice
  timestamp: 2024-01-15T10:30:00Z
  session: editing_session_42
  recent_actions: [opened, viewed, modified]
```

**Implementation**:
```python
class ContextAnchor:
    def anchor(self, raw_intent, context_sources):
        anchored = Intent(raw_intent)

        for source in context_sources:
            context = source.get_relevant_context(raw_intent)
            anchored.attach_context(context)

        return anchored
```

**When to Use**: Any intent that requires environmental context.

---

### Pattern 3: The Intent Echo

**Problem**: Users don't know if they were understood correctly.

**Solution**: Echo back the understood intent in human-readable form.

```
User: "Set up the deployment"

Echo: "I understood: Set up deployment pipeline for the
       web application to production environment using
       Docker containers with zero-downtime strategy.
       Is this correct?"
```

**Implementation**:
```python
class IntentEcho:
    def echo(self, captured_intent):
        # Convert structured intent to natural language
        readable = self.to_natural_language(captured_intent)

        # Present for confirmation
        confirmed = self.present_for_confirmation(readable)

        if confirmed:
            return captured_intent
        else:
            return self.refine_with_feedback()
```

**When to Use**: After every intent capture before proceeding.

---

## Representation Patterns

### Pattern 4: The Intent Graph

**Problem**: Intent has complex internal structure with relationships.

**Solution**: Represent intent as a directed graph of nodes and edges.

```
            ┌─────────────┐
            │   Deploy    │ (Root Goal)
            └──────┬──────┘
                   │
       ┌───────────┼───────────┐
       ▼           ▼           ▼
   ┌───────┐  ┌───────┐  ┌───────┐
   │ Build │  │ Test  │  │Monitor│ (Sub-goals)
   └───┬───┘  └───┬───┘  └───┬───┘
       │          │          │
   ┌───▼───┐  ┌───▼───┐  ┌───▼───┐
   │Docker │  │ >90%  │  │Alerts │ (Constraints)
   └───────┘  │  cov  │  └───────┘
              └───────┘
```

**Implementation**:
```python
class IntentGraph:
    def __init__(self):
        self.nodes = {}  # id -> IntentNode
        self.edges = {}  # (from, to) -> Relation

    def add_node(self, node_type, content, metadata):
        node = IntentNode(node_type, content, metadata)
        self.nodes[node.id] = node
        return node

    def add_edge(self, from_id, to_id, relation_type):
        edge = IntentEdge(from_id, to_id, relation_type)
        self.edges[(from_id, to_id)] = edge
        return edge

    def subgraph(self, root_id):
        """Extract subgraph rooted at given node"""
        pass

    def merge(self, other_graph):
        """Merge another intent graph"""
        pass
```

**When to Use**: Complex, hierarchical intents with relationships.

---

### Pattern 5: The Layered Intent

**Problem**: Intent exists at multiple levels of abstraction.

**Solution**: Represent intent in layers, from abstract to concrete.

```
Layer 4 (Mission):    "Grow the business"
         │
Layer 3 (Strategy):   "Improve customer experience"
         │
Layer 2 (Tactic):     "Reduce page load time"
         │
Layer 1 (Action):     "Optimize database queries"
         │
Layer 0 (Operation):  "Add index to users.email"
```

**Implementation**:
```python
class LayeredIntent:
    def __init__(self):
        self.layers = [[] for _ in range(5)]

    def add_at_layer(self, layer, intent):
        self.layers[layer].append(intent)

    def trace_up(self, operation_intent):
        """Trace from operation to mission"""
        trace = [operation_intent]
        current = operation_intent
        for layer in range(1, 5):
            parent = self.find_parent(current, layer)
            if parent:
                trace.append(parent)
                current = parent
        return trace

    def trace_down(self, mission_intent):
        """Trace from mission to operations"""
        pass
```

**When to Use**: Connecting high-level goals to concrete actions.

---

### Pattern 6: The Intent Vector

**Problem**: Need to compute similarity and distance between intents.

**Solution**: Embed intents in a vector space for mathematical operations.

```
Intent A: "Make it faster" → [0.8, 0.1, 0.3, 0.2, ...]
Intent B: "Optimize speed" → [0.82, 0.15, 0.28, 0.18, ...]

similarity(A, B) = 0.95  (very similar)

Intent C: "Make it prettier" → [0.2, 0.7, 0.1, 0.9, ...]

similarity(A, C) = 0.23  (quite different)
```

**Implementation**:
```python
class IntentVector:
    def __init__(self, embedder):
        self.embedder = embedder

    def embed(self, intent):
        return self.embedder.encode(intent.to_string())

    def similarity(self, intent_a, intent_b):
        vec_a = self.embed(intent_a)
        vec_b = self.embed(intent_b)
        return cosine_similarity(vec_a, vec_b)

    def nearest(self, intent, candidates, k=5):
        vec = self.embed(intent)
        distances = [(c, self.similarity(intent, c)) for c in candidates]
        return sorted(distances, key=lambda x: -x[1])[:k]
```

**When to Use**: Similarity search, clustering, classification of intents.

---

## Transformation Patterns

### Pattern 7: The Intent Transformer Chain

**Problem**: Intent must be transformed through multiple stages.

**Solution**: Chain transformers, each preserving intent while adding specificity.

```
Raw Text → Parser → Structured Intent → Enricher →
→ Enriched Intent → Validator → Validated Intent →
→ Executor → Action Plan
```

**Implementation**:
```python
class TransformerChain:
    def __init__(self):
        self.transformers = []

    def add(self, transformer):
        self.transformers.append(transformer)
        return self

    def transform(self, input_intent):
        current = input_intent
        trace = [("input", current)]

        for transformer in self.transformers:
            output = transformer.transform(current)
            trace.append((transformer.name, output))
            current = output

        return TransformResult(current, trace)
```

**When to Use**: Multi-stage intent processing pipelines.

---

### Pattern 8: The Preservation Checkpoint

**Problem**: Transformations may lose or distort intent.

**Solution**: Checkpoint at each stage and verify preservation.

```
Stage 1 ─────────────────────────────────────────────▶ Stage 2
   │                                                      │
   └──────────────── Preservation Check ──────────────────┘
                            │
                            ▼
                  "Is core intent preserved?"
                            │
                    ┌───────┴───────┐
                    ▼               ▼
                   Yes              No
                    │               │
                Proceed         Rollback
```

**Implementation**:
```python
class PreservationCheckpoint:
    def __init__(self, threshold=0.8):
        self.threshold = threshold

    def transform_with_check(self, transformer, intent):
        # Checkpoint before
        before = intent.core_features()

        # Transform
        transformed = transformer.transform(intent)

        # Checkpoint after
        after = transformed.core_features()

        # Check preservation
        preservation = self.compute_preservation(before, after)

        if preservation < self.threshold:
            raise PreservationViolation(
                f"Core intent not preserved: {preservation}"
            )

        return transformed
```

**When to Use**: Every transformation that could alter core intent.

---

### Pattern 9: The Bidirectional Bridge

**Problem**: Need to transform between different intent representations.

**Solution**: Create reversible transformations with round-trip verification.

```
Representation A ◄──────────────────────────▶ Representation B
        │                                            │
        │              Transform A→B                 │
        ├────────────────────────────────────────────▶
        │                                            │
        │              Transform B→A                 │
        ◄────────────────────────────────────────────┤
        │                                            │
        └──── Verify: A ≈ round_trip(A) ────────────┘
```

**Implementation**:
```python
class BidirectionalBridge:
    def __init__(self, forward, backward):
        self.forward = forward
        self.backward = backward

    def a_to_b(self, intent_a):
        return self.forward.transform(intent_a)

    def b_to_a(self, intent_b):
        return self.backward.transform(intent_b)

    def verify_round_trip(self, intent_a, tolerance=0.01):
        b = self.a_to_b(intent_a)
        a_prime = self.b_to_a(b)
        distance = intent_a.distance(a_prime)
        return distance < tolerance
```

**When to Use**: Transformations between different representations.

---

## Verification Patterns

### Pattern 10: The Structural Comparator

**Problem**: Need to verify two intent structures are aligned.

**Solution**: Compare structures recursively, computing alignment scores.

```
Intent A:                    Intent B:
  goal: deploy                 goal: deploy           ✓ MATCH
  constraints:                 constraints:
    - zero downtime             - zero downtime       ✓ MATCH
    - rollback                  - fast                ✗ DIFF
  values:                      values:
    reliability: 0.9            reliability: 0.7      ~ PARTIAL
```

**Implementation**:
```python
class StructuralComparator:
    def compare(self, intent_a, intent_b):
        results = {}

        # Compare goals
        results['goals'] = self.compare_goals(
            intent_a.goals, intent_b.goals
        )

        # Compare constraints
        results['constraints'] = self.compare_sets(
            intent_a.constraints, intent_b.constraints
        )

        # Compare values
        results['values'] = self.compare_values(
            intent_a.values, intent_b.values
        )

        # Compute overall score
        score = self.weighted_average(results)

        return ComparisonResult(score, results)
```

**When to Use**: Verifying machine understanding matches human intent.

---

### Pattern 11: The Invariant Guard

**Problem**: Certain properties must never change through transformation.

**Solution**: Define invariants and check them at every stage.

```
Invariant: "User must remain in control"

Before Transform: user_control = True
Transform: add_automation()
After Transform: user_control = True  ✓ INVARIANT PRESERVED

Before Transform: user_control = True
Transform: enable_auto_execute()
After Transform: user_control = False  ✗ INVARIANT VIOLATED
```

**Implementation**:
```python
class InvariantGuard:
    def __init__(self):
        self.invariants = []

    def add_invariant(self, name, check_fn):
        self.invariants.append((name, check_fn))

    def guard(self, transformer, intent):
        # Check invariants before
        before_state = self.capture_invariant_state(intent)

        # Transform
        result = transformer.transform(intent)

        # Check invariants after
        for name, check_fn in self.invariants:
            if not check_fn(result):
                raise InvariantViolation(f"Invariant '{name}' violated")

        return result
```

**When to Use**: Protecting critical properties through pipelines.

---

### Pattern 12: The Alignment Gradient

**Problem**: Binary aligned/not-aligned is too coarse.

**Solution**: Compute continuous alignment gradient with directional information.

```
Alignment Gradient:
  Overall: 0.73
  Direction: Toward constraint satisfaction
  Velocity: Improving (0.73 ← 0.68 ← 0.62)

  Components:
    goals:        0.95 ████████████████████░░░░
    constraints:  0.45 █████████░░░░░░░░░░░░░░░
    values:       0.78 ███████████████░░░░░░░░░
```

**Implementation**:
```python
class AlignmentGradient:
    def compute(self, intent_a, intent_b, history=None):
        current = self.alignment_score(intent_a, intent_b)

        gradient = {
            'score': current,
            'components': self.component_scores(intent_a, intent_b),
            'direction': self.alignment_direction(intent_a, intent_b),
        }

        if history:
            gradient['velocity'] = self.compute_velocity(history)
            gradient['trend'] = self.compute_trend(history)

        return gradient
```

**When to Use**: Understanding how alignment changes over time.

---

## Evolution Patterns

### Pattern 13: The Refinement Loop

**Problem**: Initial intent capture is rarely perfect.

**Solution**: Iteratively refine through human-machine dialogue.

```
┌─────────────────────────────────────────────┐
│                                             │
│   ┌──────────┐    ┌─────────────┐          │
└──▶│ Capture  │───▶│  Interpret  │          │
    └──────────┘    └──────┬──────┘          │
                           │                  │
                           ▼                  │
                    ┌─────────────┐          │
                    │   Display   │          │
                    └──────┬──────┘          │
                           │                  │
                           ▼                  │
                    ┌─────────────┐          │
                    │   Human     │          │
                    │  Feedback   │          │
                    └──────┬──────┘          │
                           │                  │
              ┌────────────┼────────────┐    │
              ▼            ▼            ▼    │
         Approved     Corrected     Rejected │
              │            │            │    │
              ▼            └────────────┴────┘
          Proceed
```

**Implementation**:
```python
class RefinementLoop:
    def __init__(self, max_iterations=5):
        self.max_iterations = max_iterations

    async def refine(self, initial_input):
        current = self.capture(initial_input)

        for i in range(self.max_iterations):
            interpretation = self.interpret(current)
            display = self.format_for_human(interpretation)

            feedback = await self.get_human_feedback(display)

            if feedback.approved:
                return interpretation

            if feedback.rejected:
                raise RefinementRejected()

            current = self.apply_correction(current, feedback.corrections)

        raise RefinementTimeout()
```

**When to Use**: Every intent capture process.

---

### Pattern 14: The Evolution Journal

**Problem**: Need to understand how intent evolved over time.

**Solution**: Maintain a complete journal of intent evolution.

```
Journal Entry #1: 2024-01-15T10:00:00Z
  Intent: "Make the app work better"
  Source: User initial request
  Understanding: Vague improvement request

Journal Entry #2: 2024-01-15T10:02:00Z
  Intent: "Improve app performance"
  Source: Clarification question answered
  Understanding: Performance-focused
  Change: Narrowed from general to performance

Journal Entry #3: 2024-01-15T10:05:00Z
  Intent: "Reduce page load time to under 2 seconds"
  Source: Specific metric requested
  Understanding: Specific, measurable goal
  Change: Quantified the target
```

**Implementation**:
```python
class EvolutionJournal:
    def __init__(self):
        self.entries = []

    def record(self, intent, source, understanding, change=None):
        entry = JournalEntry(
            timestamp=datetime.now(),
            intent=intent.snapshot(),
            source=source,
            understanding=understanding,
            change=change
        )
        self.entries.append(entry)
        return entry

    def trace_evolution(self):
        """Return narrative of how intent evolved"""
        return [e.summarize() for e in self.entries]

    def diff(self, entry_a, entry_b):
        """Show what changed between entries"""
        pass
```

**When to Use**: Any intent that evolves over a session.

---

### Pattern 15: The Convergence Detector

**Problem**: Need to know when refinement has stabilized.

**Solution**: Detect when changes become smaller than threshold.

```
Iteration 1: Δ = 0.45  (large change)
Iteration 2: Δ = 0.28  (medium change)
Iteration 3: Δ = 0.12  (small change)
Iteration 4: Δ = 0.03  (very small - CONVERGED)
```

**Implementation**:
```python
class ConvergenceDetector:
    def __init__(self, threshold=0.05, window=3):
        self.threshold = threshold
        self.window = window
        self.deltas = []

    def add_iteration(self, previous, current):
        delta = previous.distance(current)
        self.deltas.append(delta)
        return delta

    def has_converged(self):
        if len(self.deltas) < self.window:
            return False

        recent = self.deltas[-self.window:]
        return all(d < self.threshold for d in recent)

    def is_diverging(self):
        if len(self.deltas) < self.window:
            return False

        recent = self.deltas[-self.window:]
        return recent[-1] > recent[0]  # Getting worse
```

**When to Use**: Deciding when to stop iterative refinement.

---

## Transparency Patterns

### Pattern 16: The Explanation Generator

**Problem**: Machines make decisions that need to be explained.

**Solution**: Generate human-readable explanations for every decision.

```
Decision: Reject file upload
Explanation:
  - File size (50MB) exceeds limit (10MB)
  - File type (.exe) not in allowed list [.pdf, .doc, .txt]
  - User quota (95%) near capacity
  Recommendation: Compress file or request quota increase
```

**Implementation**:
```python
class ExplanationGenerator:
    def explain(self, decision, context):
        reasons = self.extract_reasons(decision, context)
        factors = self.list_factors(decision)
        recommendation = self.generate_recommendation(decision)

        return Explanation(
            decision=decision,
            reasons=reasons,
            factors=factors,
            recommendation=recommendation
        )

    def to_natural_language(self, explanation):
        """Convert structured explanation to readable text"""
        pass
```

**When to Use**: Every automated decision.

---

### Pattern 17: The Reasoning Trace

**Problem**: Need to show the path from input to output.

**Solution**: Record every step of reasoning with justification.

```
Reasoning Trace:
  Step 1: Parse input → Extracted entities: [user, file, action]
  Step 2: Resolve references → file = "report.pdf"
  Step 3: Check permissions → user has write access
  Step 4: Validate action → "delete" is permitted
  Step 5: Generate plan → [backup, delete, confirm]
  Step 6: Return result → Action plan ready
```

**Implementation**:
```python
class ReasoningTrace:
    def __init__(self):
        self.steps = []

    def add_step(self, operation, input, output, justification):
        step = TraceStep(
            index=len(self.steps) + 1,
            operation=operation,
            input=input,
            output=output,
            justification=justification
        )
        self.steps.append(step)
        return step

    def to_narrative(self):
        """Generate readable narrative of reasoning"""
        pass

    def to_graph(self):
        """Generate visual graph of reasoning"""
        pass
```

**When to Use**: Complex multi-step reasoning processes.

---

### Pattern 18: The Audit Log

**Problem**: Need complete history for accountability.

**Solution**: Append-only log of all significant events.

```
[2024-01-15T10:00:00.123Z] INTENT_CAPTURED user=alice intent_id=i_123
[2024-01-15T10:00:00.456Z] INTENT_INTERPRETED intent_id=i_123 confidence=0.87
[2024-01-15T10:00:01.789Z] HUMAN_CONFIRMED intent_id=i_123 user=alice
[2024-01-15T10:00:02.012Z] ACTION_STARTED intent_id=i_123 action=deploy
[2024-01-15T10:00:15.345Z] ACTION_COMPLETED intent_id=i_123 status=success
```

**Implementation**:
```python
class AuditLog:
    def __init__(self, storage):
        self.storage = storage

    def log(self, event_type, **data):
        entry = AuditEntry(
            timestamp=datetime.now(UTC),
            event_type=event_type,
            data=data
        )
        self.storage.append(entry)  # Append-only
        return entry

    def query(self, filters):
        """Query log with filters"""
        pass

    def export(self, format='json'):
        """Export log for external analysis"""
        pass
```

**When to Use**: Every system that needs accountability.

---

## Pattern Combinations

Patterns work best in combination:

### The Complete Intent Pipeline

```
Intent Funnel + Context Anchor + Intent Echo
        ↓
Intent Graph + Layered Intent
        ↓
Transformer Chain + Preservation Checkpoint
        ↓
Structural Comparator + Alignment Gradient
        ↓
Refinement Loop + Convergence Detector
        ↓
Explanation Generator + Audit Log
```

### The Verification Stack

```
Invariant Guard (always)
        ↓
Structural Comparator (structure)
        ↓
Alignment Gradient (quality)
        ↓
Reasoning Trace (transparency)
```

---

## Conclusion

These patterns are not prescriptions. They are tools.

Use them when they fit. Adapt them when they almost fit. Create new ones when nothing fits.

The goal is not pattern compliance. The goal is intent alignment.

**Patterns serve intent. Never the reverse.**

---

*"A pattern is a solution to a problem in a context. In the context of human-machine alignment, every pattern must serve the preservation of human intent."*

