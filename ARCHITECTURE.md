# Architecture

**Deep Technical Design of Intent Bridge**

This document describes the internal architecture of Intent Bridge for developers who want to understand, extend, or contribute to the system.

---

## Design Principles

### 1. Structural Over Statistical
Every alignment decision is based on graph structure, not vector similarity. This provides:
- Explainability (why is it aligned?)
- Verifiability (prove alignment mathematically)
- Debuggability (trace failures to specific structures)

### 2. Transparency by Construction
The architecture makes hiding information difficult. Every state change flows through observable channels.

### 3. Composition Over Inheritance
Components compose through well-defined interfaces. New agents, verifiers, and schemas plug in without modifying core.

### 4. Human Always in Loop
No autonomous action without human visibility. The architecture enforces checkpoints.

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           INTENT BRIDGE                                 │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                         INTERFACE LAYER                          │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │   │
│  │  │  REST API   │  │  WebSocket  │  │  Python API (direct)    │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                  │                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                         BRIDGE LAYER                             │   │
│  │  ┌─────────────────────────────────────────────────────────────┐│   │
│  │  │  IntentBridge                                               ││   │
│  │  │  - Session management                                       ││   │
│  │  │  - Coordination                                             ││   │
│  │  │  - Metrics                                                  ││   │
│  │  └─────────────────────────────────────────────────────────────┘│   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                  │                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      CO-EVOLUTION LAYER                          │   │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────────┐   │   │
│  │  │ Evolution     │  │ Session       │  │ Phase             │   │   │
│  │  │ Engine        │  │ Manager       │  │ Controller        │   │   │
│  │  └───────────────┘  └───────────────┘  └───────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                  │                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                         CORE LAYER                               │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │   │
│  │  │   Intent    │  │    Trace    │  │   Verify    │             │   │
│  │  │   Schema    │  │   Tracker   │  │   Engine    │             │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘             │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                  │                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                      TRANSPARENCY LAYER                          │   │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────────┐   │   │
│  │  │ Event Bus     │  │ Glassbox      │  │ State             │   │   │
│  │  │               │  │ Subscriber    │  │ Manager           │   │   │
│  │  └───────────────┘  └───────────────┘  └───────────────────┘   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                  │                                      │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                        AGENT LAYER                               │   │
│  │  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐    │   │
│  │  │ Clarifier │  │ Verifier  │  │Implementer│  │ Custom... │    │   │
│  │  └───────────┘  └───────────┘  └───────────┘  └───────────┘    │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Core Components

### Intent Schema (`core/intent/schema.py`)

The fundamental data structures for representing intent.

```python
@dataclass
class IntentNode:
    """Single unit of intent"""
    id: str
    intent_type: IntentType        # GOAL, CONSTRAINT, CONTEXT, VALUE
    natural: str                   # Natural language expression
    formal: Dict[str, Any]         # Structured representation
    human_uncertainty: float       # 0.0 = clear, 1.0 = completely unclear
    machine_uncertainty: float     # 0.0 = understood, 1.0 = no understanding
    source: str                    # "human" or "machine"
    created: str                   # ISO timestamp
    metadata: Dict[str, Any]       # Extension point

@dataclass
class IntentEdge:
    """Relationship between intent nodes"""
    source_id: str
    target_id: str
    relation: RelationType         # REQUIRES, CONFLICTS, SUPPORTS, etc.
    strength: float                # 0.0 to 1.0
    metadata: Dict[str, Any]

@dataclass
class IntentGraph:
    """Complete intent representation"""
    id: str
    name: str
    nodes: Dict[str, IntentNode]
    edges: List[IntentEdge]

    def total_opacity(self) -> Dict[str, float]:
        """Calculate overall opacity scores"""

    def get_uncertain_nodes(self, threshold: float) -> List[IntentNode]:
        """Find nodes needing clarification"""
```

### Transformation Tracker (`core/trace/tracker.py`)

Records every change to intent with full reversibility.

```python
@dataclass
class TraceRecord:
    """Single transformation record"""
    id: str
    timestamp: str
    operation: str                 # "create", "transform", "refine", etc.
    before: Optional[Any]          # State before (None for creation)
    after: Any                     # State after
    agent_id: Optional[str]        # Who made this change
    reversible: bool               # Can this be undone?
    meaning_preserved: float       # 0.0 to 1.0

class TraceChain:
    """Linked list of transformations"""
    records: List[TraceRecord]

    def replay_to(self, record_id: str) -> Any:
        """Reconstruct state at any point"""

    def divergence_from(self, record_id: str) -> float:
        """Measure drift from a reference point"""
```

### Alignment Verifier (`core/verify/verifier.py`)

Structural verification of alignment.

```python
class AlignmentVerifier:
    """Verifies structural alignment between intent and output"""

    def verify(
        self,
        intent_graph: IntentGraph,
        output_description: str,
        context: Optional[Dict] = None
    ) -> VerificationResult:
        """
        Returns:
            VerificationResult with:
            - status: "verified" | "partial" | "failed"
            - coverage: float (0.0 to 1.0)
            - uncovered_nodes: List[str]
            - constraint_violations: List[str]
            - confidence: float
        """

class StructuralMatcher:
    """Graph-theoretic matching"""

    def match_structures(
        self,
        intent_graph: IntentGraph,
        output_graph: Any
    ) -> MatchResult:
        """Compare graph structures for alignment"""
```

### Co-Evolution Engine (`core/evolve/engine.py`)

Manages the iterative refinement process.

```python
class EvolutionPhase(Enum):
    CAPTURE = "capture"           # Initial intent expression
    CLARIFICATION = "clarification"  # Resolving ambiguity
    REFINEMENT = "refinement"     # Iterating on details
    VERIFICATION = "verification" # Checking alignment
    COMPLETION = "completion"     # Session done

class CoEvolutionEngine:
    """Drives the co-evolution process"""

    def start(self, initial_intent: str) -> EvolutionState:
        """Begin new co-evolution"""

    def human_input(self, message: str) -> EvolutionState:
        """Process human clarification"""

    def machine_infer(self, node_id: str) -> List[Inference]:
        """Machine generates inferences"""

    def validate(self, inference_id: str, valid: bool) -> EvolutionState:
        """Human validates machine inference"""

    def transition_phase(self, to_phase: EvolutionPhase):
        """Move to next phase"""
```

---

## Event Bus Architecture

The event bus is the nervous system - all component communication flows through it.

```
┌─────────────────────────────────────────────────────────────┐
│                        EVENT BUS                            │
│                                                             │
│  Publishers                              Subscribers        │
│  ──────────                              ───────────        │
│  ┌─────────┐                             ┌─────────┐       │
│  │ Agents  │ ────┐                  ┌───▶│Glassbox │       │
│  └─────────┘     │                  │    └─────────┘       │
│  ┌─────────┐     │    ┌────────┐    │    ┌─────────┐       │
│  │ Engine  │ ────┼───▶│  Bus   │────┼───▶│ Logger  │       │
│  └─────────┘     │    └────────┘    │    └─────────┘       │
│  ┌─────────┐     │                  │    ┌─────────┐       │
│  │ Human   │ ────┘                  └───▶│WebSocket│       │
│  └─────────┘                             └─────────┘       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Event Types

```python
class EventType(Enum):
    # Agent events
    AGENT_THOUGHT = "agent_thought"
    AGENT_DECISION = "agent_decision"
    AGENT_ACTION = "agent_action"
    AGENT_ERROR = "agent_error"

    # Intent events
    INTENT_CREATED = "intent_created"
    INTENT_TRANSFORMED = "intent_transformed"
    INTENT_VALIDATED = "intent_validated"

    # Session events
    SESSION_STARTED = "session_started"
    SESSION_PHASE_CHANGED = "session_phase_changed"
    SESSION_COMPLETED = "session_completed"

    # Alignment events
    ALIGNMENT_CHECKED = "alignment_checked"
    ALIGNMENT_WARNING = "alignment_warning"

    # Human events
    HUMAN_INPUT = "human_input"
    HUMAN_VALIDATION = "human_validation"
```

---

## Agent Architecture

Agents follow a standard pattern for transparency.

```python
class BaseAgent:
    """Base class for all agents"""

    def __init__(self, name: str, event_bus: EventBus):
        self.name = name
        self.event_bus = event_bus
        self.state = AgentState.IDLE

    def emit_thought(self, thought: str, confidence: float):
        """Make thinking visible"""
        self.event_bus.emit(Event(
            type=EventType.AGENT_THOUGHT,
            source_id=self.name,
            payload={"thought": thought, "confidence": confidence}
        ))

    def emit_decision(self, decision: str, reasoning: str):
        """Make decision visible"""
        self.event_bus.emit(Event(
            type=EventType.AGENT_DECISION,
            source_id=self.name,
            payload={"decision": decision, "reasoning": reasoning}
        ))

    @abstractmethod
    async def process(self, input: Any) -> Any:
        """Agent-specific processing - must emit thoughts/decisions"""
        pass
```

---

## Data Flow

### Session Creation Flow

```
Human                    Bridge                   Engine                    EventBus
  │                        │                        │                          │
  │── new_session(intent)─▶│                        │                          │
  │                        │── start(intent)───────▶│                          │
  │                        │                        │── emit(SESSION_STARTED)─▶│
  │                        │                        │                          │
  │                        │                        │── create_graph()         │
  │                        │                        │── emit(INTENT_CREATED)──▶│
  │                        │                        │                          │
  │                        │                        │── machine_infer()        │
  │                        │                        │── emit(AGENT_THOUGHT)───▶│
  │                        │                        │── emit(AGENT_DECISION)──▶│
  │                        │                        │                          │
  │◀── result ─────────────│◀── state ─────────────│                          │
  │                        │                        │                          │
```

### Validation Flow

```
Human                    Bridge                   Engine                    Verifier
  │                        │                        │                          │
  │── validate(id, true)──▶│                        │                          │
  │                        │── validate(id, true)──▶│                          │
  │                        │                        │── update_node()          │
  │                        │                        │── recalculate_clarity()  │
  │                        │                        │                          │
  │                        │                        │  [if clarity > threshold]│
  │                        │                        │── verify()──────────────▶│
  │                        │                        │                          │── check_alignment()
  │                        │                        │◀── result ───────────────│
  │                        │                        │                          │
  │◀── result ─────────────│◀── state ─────────────│                          │
  │                        │                        │                          │
```

---

## Glassbox State

The glassbox aggregates all system state for UI consumption.

```python
@dataclass
class GlassboxState:
    """Complete observable state"""

    # Header
    header: HeaderState           # Title, phase, alignment badge

    # Agents
    agents: List[AgentView]       # All agent states
    # Each agent has:
    #   - id, name, type
    #   - status (idle, thinking, deciding, acting)
    #   - thought_bubble (visible thoughts)
    #   - decision_display (current decision)
    #   - alignment_indicator

    # Intents
    intents: List[IntentView]     # All intent nodes
    # Each intent has:
    #   - id, content, type
    #   - source (human/machine)
    #   - uncertainty bars
    #   - status

    # Events
    events: List[EventView]       # Recent event feed

    # Alignment
    alignment: AlignmentIndicator # Overall alignment state

    # Actions
    actions: List[ActionButton]   # Available user actions

    # Meta
    meta: MetaInfo                # Connection status, timestamps
```

---

## Extension Points

### Custom Agents

```python
# agents/custom/my_agent.py
from agents.base import BaseAgent

class MyDomainAgent(BaseAgent):
    agent_type = "my_domain"

    async def process(self, intent_node):
        self.emit_thought("Analyzing for my domain...")
        # Domain-specific logic
        result = await self.analyze(intent_node)
        self.emit_decision(result, "Based on domain rules")
        return result
```

### Custom Intent Types

```python
# core/intent/extensions/medical.py
from core.intent.schema import IntentType

class MedicalIntentType(IntentType):
    DIAGNOSIS = "diagnosis"
    TREATMENT = "treatment"
    CONTRAINDICATION = "contraindication"
```

### Custom Verifiers

```python
# core/verify/extensions/compliance.py
from core.verify.verifier import AlignmentVerifier

class ComplianceVerifier(AlignmentVerifier):
    def __init__(self, regulations: List[Regulation]):
        self.regulations = regulations

    def verify(self, intent_graph, output):
        # Check against compliance rules
        pass
```

---

## Performance Considerations

### Intent Graph Size
- Tested up to 1000 nodes
- O(n) for most operations
- O(n²) for full verification (can be optimized with indexes)

### Event Bus Throughput
- Synchronous by default (transparent)
- Async mode available for high-throughput
- Events are not persisted (add subscriber for persistence)

### WebSocket Updates
- Debounced at 100ms to prevent flooding
- Full state sync on connect
- Delta updates during session

---

## Security Architecture

See [SECURITY.md](SECURITY.md) for detailed security documentation.

Key architectural security features:
- No eval() or dynamic code execution
- Input sanitization at all boundaries
- Event bus cannot execute code
- LLM outputs are treated as untrusted

---

## Testing Architecture

```
tests/
├── unit/
│   ├── core/           # Pure function tests
│   ├── agents/         # Agent logic tests
│   └── verify/         # Verifier tests
├── integration/
│   ├── bridge/         # End-to-end bridge tests
│   └── api/            # API endpoint tests
└── e2e/
    ├── web/            # Browser tests
    └── mobile/         # Mobile app tests
```

---

## Future Architecture Considerations

### Planned Improvements
- Database persistence layer (PostgreSQL)
- Distributed event bus (Redis)
- Horizontal scaling (Kubernetes)
- Edge deployment (local LLM)

### Research Directions
- Formal verification integration
- Differential privacy for intent
- Federated co-evolution

---

**This architecture is not fixed**. It evolves with contributions. See [CONTRIBUTING.md](CONTRIBUTING.md) to help shape it.
