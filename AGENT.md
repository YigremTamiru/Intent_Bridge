# AGENT.md - Technical Guide for AI Co-Architects

This document provides technical implementation details, architectural patterns, and development guidelines for AI agents working on the Intent Bridge codebase.

## System Architecture

### Core Principles

1. **Separation of Concerns**: Each module has a single, well-defined responsibility
2. **Event-Driven**: Components communicate via publish-subscribe patterns
3. **Type Safety**: Pydantic models enforce data contracts
4. **Async-First**: All I/O operations are asynchronous
5. **Transparency**: All state changes are observable via Glassbox

### Architectural Layers

```
┌──────────────────────────────────────────────────────────┐
│ Interface Layer (bridge/interface.py)                    │
│ - User-facing API                                         │
│ - Session management                                      │
│ - Synchronous wrappers for async operations              │
└────────────────────────┬─────────────────────────────────┘
                         ↓
┌──────────────────────────────────────────────────────────┐
│ Substrate Layer (bridge/substrate.py)                    │
│ - Shared state management                                 │
│ - Intent graph operations                                 │
│ - Co-evolution state machine                              │
└────────────────────────┬─────────────────────────────────┘
                         ↓
┌──────────────────────────────────────────────────────────┐
│ Core Layer (core/)                                        │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│ │   Intent     │ │   Evolve     │ │   Verify     │      │
│ │   (Graph)    │ │  (Session)   │ │ (Alignment)  │      │
│ └──────────────┘ └──────────────┘ └──────────────┘      │
│ ┌──────────────┐                                         │
│ │    Trace     │                                         │
│ │ (Transform)  │                                         │
│ └──────────────┘                                         │
└────────────────────────┬─────────────────────────────────┘
                         ↓
┌──────────────────────────────────────────────────────────┐
│ Supporting Systems                                        │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│ │   Agents     │ │  EventBus    │ │  Glassbox    │      │
│ │ (LLM/Logic)  │ │  (Pub/Sub)   │ │(Transparency)│      │
│ └──────────────┘ └──────────────┘ └──────────────┘      │
└──────────────────────────────────────────────────────────┘
```

## Key Components

### 1. Intent Representation (core/intent/)

**Intent Graph Structure**:
```python
class IntentNode:
    id: str                    # Unique identifier
    type: IntentType           # Node classification
    content: str               # Natural language content
    structured: Dict[str, Any] # Structured representation
    confidence: float          # Confidence score (0-1)
    source: str                # "human" or "machine"
    timestamp: float           # Creation time
    validated: bool            # Human validation status
    parent_ids: List[str]      # Parent nodes
    metadata: Dict[str, Any]   # Extensible metadata

class IntentGraph:
    nodes: Dict[str, IntentNode]
    edges: List[Tuple[str, str, str]]  # (from_id, to_id, relation_type)

    def add_node(self, node: IntentNode) -> None
    def get_subgraph(self, root_id: str) -> IntentGraph
    def get_ancestors(self, node_id: str) -> List[str]
    def get_descendants(self, node_id: str) -> List[str]
    def merge(self, other: IntentGraph) -> None
```

**Design Patterns**:
- Use immutable node IDs (UUID v4)
- Maintain topological ordering for dependencies
- Track provenance through parent_ids
- Support graph versioning for rollback

### 2. Co-Evolution Engine (core/evolve/)

**State Machine**:
```python
class CoEvolutionPhase(Enum):
    INITIALIZATION = "initialization"  # Initial intent capture
    INFERENCE = "inference"            # Machine infers requirements
    VALIDATION = "validation"          # Human validates inferences
    SYNTHESIS = "synthesis"            # Consolidate understanding
    VERIFICATION = "verification"      # Verify implementation
    COMPLETE = "complete"              # Session complete

class CoEvolutionSession:
    session_id: str
    phase: CoEvolutionPhase
    intent_graph: IntentGraph
    evolution_history: List[EvolutionStep]
    clarity_score: float  # 0-1, computed from graph metrics
```

**Evolution Cycle**:
```
1. Human Input → Add nodes to graph
2. Machine Inference → Generate child nodes
3. Human Validation → Update node.validated
4. Clarity Computation → Analyze graph structure
5. Phase Transition → When clarity threshold reached
```

**Clarity Metrics**:
```python
def compute_clarity(graph: IntentGraph) -> float:
    """
    Clarity = f(validation_ratio, inference_acceptance,
                 constraint_coverage, semantic_coherence)

    High clarity indicates:
    - Most inferences validated
    - Constraints well-defined
    - Minimal contradictions
    - Rich semantic connections
    """
    validation_ratio = validated_nodes / total_nodes
    inference_acceptance = accepted_inferences / total_inferences
    constraint_coverage = has_sufficient_constraints(graph)
    semantic_coherence = compute_semantic_coherence(graph)

    return weighted_average([
        (validation_ratio, 0.3),
        (inference_acceptance, 0.3),
        (constraint_coverage, 0.2),
        (semantic_coherence, 0.2)
    ])
```

### 3. Alignment Verification (core/verify/)

**Structural Verification Algorithm**:
```python
class VerificationResult:
    status: str  # "aligned", "partial", "misaligned"
    intent_coverage: float  # 0-1
    transformation_traceability: float  # 0-1
    constraint_satisfaction: Dict[str, bool]
    gaps: List[str]  # Missing requirements
    deviations: List[str]  # Untraced additions

def verify_alignment(
    intent_graph: IntentGraph,
    output: str,
    trace: TransformationTrace
) -> VerificationResult:
    """
    Structural verification algorithm:

    1. Parse output into structured representation
    2. Map output elements to intent nodes
    3. Verify all intent nodes have corresponding output
    4. Verify all output has traceable intent origin
    5. Check constraint satisfaction
    6. Compute coverage and traceability scores
    """
```

**Verification Strategies**:
- **Intent Coverage**: Every validated intent node must map to output
- **Output Traceability**: Every output element must trace to intent
- **Constraint Satisfaction**: All hard constraints must be satisfied
- **Semantic Preservation**: Meaning must be preserved through transformations

### 4. Transformation Tracking (core/trace/)

**Trace Structure**:
```python
class TransformationStep:
    step_id: str
    input_nodes: List[str]  # Intent node IDs
    transformation_type: str  # "inference", "synthesis", "implementation"
    output: Any
    agent_id: str
    reasoning: str  # Human-readable explanation
    timestamp: float

class TransformationTrace:
    steps: List[TransformationStep]

    def get_lineage(self, output_id: str) -> List[TransformationStep]
    def verify_provenance(self, intent_id: str) -> bool
```

### 5. Shared Substrate (bridge/substrate.py)

**Critical Responsibilities**:
- Thread-safe graph operations
- Event emission for all state changes
- Session isolation
- Snapshot/restore for debugging

**Implementation Pattern**:
```python
class SharedSubstrate:
    def __init__(self):
        self._sessions: Dict[str, CoEvolutionSession] = {}
        self._lock = asyncio.Lock()
        self._event_bus = EventBus()

    async def update_graph(
        self,
        session_id: str,
        operation: Callable
    ) -> None:
        async with self._lock:
            session = self._sessions[session_id]
            old_state = session.snapshot()

            operation(session.intent_graph)

            # Emit event
            await self._event_bus.publish(
                "substrate.graph.updated",
                {
                    "session_id": session_id,
                    "old_state": old_state,
                    "new_state": session.snapshot()
                }
            )
```

## Agent System (agents/)

### Agent Interface

```python
class Agent(ABC):
    @abstractmethod
    async def process(
        self,
        substrate: SharedSubstrate,
        session_id: str,
        input: Any
    ) -> AgentResponse:
        """
        All agents must implement this interface.

        Pattern:
        1. Read from substrate
        2. Perform computation (may call LLM)
        3. Write to substrate via substrate methods
        4. Return structured response
        """
```

### Clarifier Agent

Helps machine understand human intent through clarification questions.

```python
class ClarifierAgent(Agent):
    async def process(
        self,
        substrate: SharedSubstrate,
        session_id: str,
        context: Dict
    ) -> List[str]:
        """
        Generate clarification questions based on:
        - Ambiguous intent nodes
        - Missing constraints
        - Contradictory requirements
        - Underspecified goals
        """
```

### Implementer Agent

Generates implementation from validated intent.

```python
class ImplementerAgent(Agent):
    async def process(
        self,
        substrate: SharedSubstrate,
        session_id: str,
        intent_graph: IntentGraph
    ) -> Implementation:
        """
        Generate implementation ensuring:
        - All validated nodes addressed
        - All constraints satisfied
        - Transformation traced
        - Verification hooks included
        """
```

## Event System (eventbus/)

### Channel Design

```python
class Channel(Enum):
    # Substrate events
    SUBSTRATE_GRAPH_UPDATED = "substrate.graph.updated"
    SUBSTRATE_SESSION_CREATED = "substrate.session.created"
    SUBSTRATE_SESSION_COMPLETED = "substrate.session.completed"

    # Evolution events
    EVOLUTION_PHASE_CHANGED = "evolution.phase.changed"
    EVOLUTION_CLARITY_UPDATED = "evolution.clarity.updated"

    # Agent events
    AGENT_INFERENCE_GENERATED = "agent.inference.generated"
    AGENT_QUESTION_ASKED = "agent.question.asked"

    # Human events
    HUMAN_VALIDATED = "human.validated"
    HUMAN_CLARIFIED = "human.clarified"
```

### Subscriber Pattern

```python
class GlassboxSubscriber:
    async def on_event(self, channel: str, data: Dict) -> None:
        """
        Update glassbox state for transparency.

        All state changes flow through event bus,
        ensuring complete observability.
        """
        await self._glassbox.record_event(channel, data)
```

## Backend API (backend/)

### WebSocket Protocol

```json
// Client → Server
{
  "type": "session.new",
  "data": {
    "initial_intent": "Build a secure API"
  }
}

{
  "type": "human.says",
  "data": {
    "session_id": "abc123",
    "message": "Focus on authentication"
  }
}

{
  "type": "human.validates",
  "data": {
    "session_id": "abc123",
    "node_id": "node_xyz",
    "is_valid": true,
    "feedback": "Correct interpretation"
  }
}

// Server → Client
{
  "type": "evolution.update",
  "data": {
    "session_id": "abc123",
    "phase": "inference",
    "clarity": 0.65,
    "graph": { /* IntentGraph snapshot */ }
  }
}

{
  "type": "agent.inference",
  "data": {
    "session_id": "abc123",
    "inference": {
      "node_id": "node_abc",
      "content": "Require JWT authentication",
      "confidence": 0.85
    }
  }
}
```

### REST Endpoints

```python
# Session management
POST   /sessions                    # Create session
GET    /sessions/{id}               # Get session state
DELETE /sessions/{id}               # Complete session

# Intent operations
POST   /sessions/{id}/intent        # Add intent
POST   /sessions/{id}/validate      # Validate node
GET    /sessions/{id}/pending       # Get pending validations

# Verification
POST   /sessions/{id}/verify        # Verify output
GET    /sessions/{id}/trace         # Get transformation trace

# Glassbox
GET    /sessions/{id}/glassbox      # Get full state
GET    /sessions/{id}/visualize     # Get visualization
```

## Mobile App (mobile/)

### State Management

```typescript
// zustand store
interface IntentBridgeStore {
  session: CoEvolutionSession | null;
  connected: boolean;
  pendingValidations: IntentNode[];

  // Actions
  connect: () => Promise<void>;
  newSession: (intent: string) => Promise<void>;
  validate: (nodeId: string, isValid: boolean) => Promise<void>;
  sendMessage: (message: string) => Promise<void>;
}
```

### WebSocket Integration

```typescript
const useWebSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const socket = io('ws://localhost:8090');

    socket.on('evolution.update', (data) => {
      store.updateSession(data);
    });

    socket.on('agent.inference', (data) => {
      store.addPendingValidation(data.inference);
    });

    return () => socket.disconnect();
  }, []);

  return socket;
};
```

### Intent Graph Visualization

```typescript
// Force-directed graph layout
const IntentGraph: React.FC<{ graph: IntentGraph }> = ({ graph }) => {
  // Use react-native-svg for rendering
  // Implement force simulation for node positioning
  // Color nodes by type and validation status
  // Show edges with directional arrows
  // Support tap for node details
  // Haptic feedback on validation
};
```

## Development Patterns

### Adding a New Intent Type

```python
# 1. Update enum
class IntentType(Enum):
    # ... existing types
    NEW_TYPE = "new_type"

# 2. Update validation logic
def validate_intent_node(node: IntentNode) -> bool:
    if node.type == IntentType.NEW_TYPE:
        # Add type-specific validation
        pass

# 3. Update visualization
def get_node_color(node: IntentNode) -> str:
    colors = {
        # ... existing mappings
        IntentType.NEW_TYPE: "#hexcolor"
    }
    return colors[node.type]

# 4. Update mobile UI
const NODE_COLORS = {
  // ... existing mappings
  new_type: '#hexcolor'
};
```

### Adding a New Agent

```python
# 1. Implement Agent interface
class NewAgent(Agent):
    async def process(
        self,
        substrate: SharedSubstrate,
        session_id: str,
        input: Any
    ) -> AgentResponse:
        # Implementation
        pass

# 2. Register with event bus
event_bus.subscribe(
    Channel.TRIGGER_CHANNEL,
    NewAgent().process
)

# 3. Add to backend routing
@app.post("/sessions/{id}/trigger_new_agent")
async def trigger_new_agent(id: str):
    await event_bus.publish(
        Channel.TRIGGER_CHANNEL,
        {"session_id": id}
    )
```

### Adding Verification Strategy

```python
# 1. Implement verification function
def verify_new_aspect(
    intent_graph: IntentGraph,
    output: Any
) -> float:
    """Return score 0-1"""
    pass

# 2. Add to verification pipeline
class AlignmentVerifier:
    def verify(self, graph, output, trace):
        scores = {
            # ... existing verifications
            "new_aspect": verify_new_aspect(graph, output)
        }
        return VerificationResult(scores)
```

## Testing Strategy

### Unit Tests

```python
def test_intent_graph_add_node():
    graph = IntentGraph()
    node = IntentNode(
        id="test_1",
        type=IntentType.GOAL,
        content="Test goal",
        source="human"
    )
    graph.add_node(node)
    assert "test_1" in graph.nodes

def test_clarity_computation():
    session = CoEvolutionSession("test")
    # Add validated nodes
    # Add pending nodes
    clarity = session.compute_clarity()
    assert 0 <= clarity <= 1
```

### Integration Tests

```python
async def test_co_evolution_cycle():
    bridge = IntentBridge("test")

    # Initialize
    result = bridge.new_session("Build API")
    assert result['phase'] == 'initialization'

    # Machine inference
    # (automatic via agent)
    await asyncio.sleep(0.1)  # Allow async processing

    # Human validation
    pending = bridge.get_pending_validations()
    bridge.validate(pending[0]['node_id'], True)

    # Check phase progression
    state = bridge.get_session_state()
    assert state['clarity'] > result['clarity']
```

### End-to-End Tests

```python
async def test_full_session():
    """Test complete co-evolution session"""
    bridge = IntentBridge("e2e_test")

    # Session flow
    bridge.new_session("Complex intent")
    bridge.human_says("Clarification 1")
    bridge.human_says("Clarification 2")

    # Validate inferences
    for validation in bridge.get_pending_validations():
        bridge.validate(validation['node_id'], True)

    # Verify implementation
    result = bridge.verify("Implementation description")
    assert result['verification']['status'] == 'aligned'

    # Complete
    summary = bridge.complete()
    assert summary['final_clarity'] >= 0.8
```

## Performance Considerations

### Graph Operations
- Use adjacency list representation for O(1) edge lookups
- Implement graph caching for frequently accessed subgraphs
- Batch node additions when possible
- Prune obsolete nodes in completed sessions

### LLM Calls
- Cache embeddings for semantic similarity
- Batch inference requests when possible
- Implement timeout and retry logic
- Use streaming for long responses

### WebSocket Scaling
- Implement connection pooling
- Use Redis for session state in multi-instance deployments
- Compress large graph updates
- Rate limit client requests

## Security Considerations

### Input Validation
- Sanitize all natural language inputs
- Validate node IDs and session IDs
- Limit graph size and depth
- Prevent injection attacks

### Session Isolation
- Ensure sessions cannot access each other's data
- Implement proper authentication/authorization
- Audit all state modifications
- Secure WebSocket connections (WSS)

## Debugging and Observability

### Glassbox Inspector

```python
# Access full state
glassbox = GlassboxState(session_id)
print(glassbox.render_current_state())

# Visualize intent graph
print(glassbox.render_intent_graph())

# Show evolution history
for step in glassbox.get_evolution_history():
    print(f"{step.timestamp}: {step.event_type}")
```

### Logging Strategy

```python
import logging

# Module-level loggers
logger = logging.getLogger(__name__)

# Structured logging
logger.info(
    "intent_node_added",
    extra={
        "session_id": session_id,
        "node_id": node.id,
        "node_type": node.type.value,
        "source": node.source
    }
)
```

### Tracing

```python
# Enable full transformation tracing
session.enable_tracing()

# Access trace
trace = session.get_transformation_trace()
for step in trace.steps:
    print(f"{step.transformation_type}: {step.input_nodes} → {step.output}")
```

## Common Pitfalls

1. **Bypassing Substrate**: Always use substrate methods for state changes to ensure event emission
2. **Blocking Async**: Never call sync code from async context without proper handling
3. **Graph Cycles**: Validate DAG property when adding edges
4. **Session Leaks**: Always complete or timeout abandoned sessions
5. **LLM Assumptions**: Never assume LLM output format; always validate and parse defensively

## Best Practices

1. **Immutability**: Treat intent nodes as immutable; create new nodes for modifications
2. **Event-First**: Emit events before returning from state-changing operations
3. **Type Safety**: Use Pydantic models for all data structures
4. **Error Handling**: Gracefully degrade when LLM calls fail
5. **Testing**: Write tests for all graph operations and state transitions
6. **Documentation**: Update this file when adding new components

## Future Directions

### Planned Features
- Multi-agent collaboration (multiple machines, one human)
- Intent persistence and replay
- Advanced visualization (3D graph, timeline view)
- Integration with development tools (IDE plugins)
- Formal verification methods (SMT solvers)

### Research Areas
- Optimal clarity metrics
- Automated inference strategies
- Intent compression techniques
- Cross-session learning

## Questions for Co-Architects

When working on this codebase, consider:

1. **Does this change maintain structural alignment?**
2. **Are all state changes observable via Glassbox?**
3. **Can this operation be traced back to human intent?**
4. **Does this preserve the co-evolution property?**
5. **Is this change transparent and auditable?**

---

**Version**: 0.1.0
**Last Updated**: 2026-01-12

For general usage, see [README.md](README.md)
