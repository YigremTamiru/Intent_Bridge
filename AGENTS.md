# Intent Bridge Agents

**The Intelligence Layer of Human-Machine Co-Evolution**

This document describes the agent architecture within the Intent Bridge system. These agents operate transparently through the Glassbox, enabling humans to observe their reasoning, decisions, and alignment in real-time.

---

## Agent Philosophy

Traditional AI agents operate as black boxes - you give input, receive output, with no visibility into the process. Intent Bridge agents follow the **Glassbox Principle**:

> Every thought, decision, and uncertainty is visible. The human can see the machine thinking.

This transparency enables:
- Real-time alignment verification
- Human intervention at any point
- Trust through visibility, not faith
- Collaborative refinement of understanding

---

## Agent Types

### 1. Clarifier Agent

**Purpose**: Resolve ambiguity in human intent expression.

**Behavior**:
- Identifies unclear aspects of intent
- Generates clarifying questions
- Proposes interpretations for validation
- Refines intent based on human feedback

**Visible State**:
```
┌─────────────────────────────────────┐
│  CLARIFIER                          │
│  Status: Thinking                   │
│  ─────────────────────────────────  │
│  Thought: "The term 'fast' is       │
│  ambiguous. Does user mean          │
│  <100ms or <1s response time?"      │
│  ─────────────────────────────────  │
│  Confidence: 72%                    │
│  Alignment: 0.85                    │
└─────────────────────────────────────┘
```

**LLM Prompts**:
```python
CLARIFY_PROMPT = """
Analyze this intent for ambiguity:
{intent}

Identify aspects that could have multiple interpretations.
For each ambiguity, suggest a clarifying question.
"""
```

---

### 2. Verifier Agent

**Purpose**: Check structural alignment between intent and output.

**Behavior**:
- Compares intent graph structure to implementation
- Identifies missing constraints
- Flags potential misalignment
- Provides verification confidence

**Visible State**:
```
┌─────────────────────────────────────┐
│  VERIFIER                           │
│  Status: Verifying                  │
│  ─────────────────────────────────  │
│  Checking: Constraint satisfaction  │
│  Result: 3/4 constraints met        │
│  Missing: "Error handling for       │
│  network failures"                  │
│  ─────────────────────────────────  │
│  Confidence: 89%                    │
│  Alignment: 0.75                    │
└─────────────────────────────────────┘
```

---

### 3. Implementer Agent

**Purpose**: Transform verified intent into executable output.

**Behavior**:
- Takes verified intent graph
- Generates implementation plan
- Produces code/artifacts
- Maintains traceability to intent nodes

**Visible State**:
```
┌─────────────────────────────────────┐
│  IMPLEMENTER                        │
│  Status: Generating                 │
│  ─────────────────────────────────  │
│  Current: Building API endpoint     │
│  Progress: 60%                      │
│  Linked to: Intent node #3          │
│  ─────────────────────────────────  │
│  Confidence: 94%                    │
│  Alignment: 0.92                    │
└─────────────────────────────────────┘
```

---

### 4. Synthesizer Agent

**Purpose**: Combine multiple intent fragments into coherent whole.

**Behavior**:
- Merges related intent nodes
- Resolves conflicts between intents
- Creates unified representation
- Maintains provenance

---

## Agent States

Each agent can be in one of these states:

| State | Icon | Description |
|-------|------|-------------|
| `idle` | ○ | Ready, not active |
| `thinking` | ◐ (pulse) | Processing, formulating |
| `deciding` | ◑ (spin) | Making a decision |
| `acting` | ● (bounce) | Executing action |
| `waiting` | ◔ | Awaiting human input |
| `error` | ✕ (shake) | Encountered problem |
| `complete` | ✓ | Task finished |

---

## Agent Communication

Agents communicate through the **Event Bus**:

```python
# Agent publishes thought
event_bus.emit(Event(
    type=EventType.AGENT_THOUGHT,
    source_id="clarifier",
    payload={
        "thought": "User intent has 3 ambiguous terms",
        "confidence": 0.85
    }
))

# Other agents and Glassbox receive
@subscriber
def on_agent_thought(event):
    update_glassbox(event)
    notify_human(event)
```

---

## Agent-Human Protocol

### Validation Flow

```
Human Intent → Clarifier → Questions → Human Answers → Refined Intent
                              ↓
                        [Visible in Glassbox]
```

### Verification Flow

```
Intent + Output → Verifier → Alignment Report → Human Approval/Rejection
                                   ↓
                            [Visible in Glassbox]
```

### Co-Evolution Cycle

```
┌──────────────────────────────────────────────────────────┐
│                                                          │
│   Human Intent ──→ Agent Processing ──→ Machine Output   │
│        ↑                  ↓                    │         │
│        │           [Glassbox View]             │         │
│        │                  ↓                    │         │
│        └──── Human Feedback ←──────────────────┘         │
│                                                          │
│   Each cycle increases clarity and alignment             │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## LLM Integration

Agents use free LLM APIs for intelligence:

### Groq Client
```python
class GroqClient:
    model = "llama-3.1-8b-instant"

    async def complete(self, prompt: str) -> str:
        # Fast, free inference
        ...
```

### OpenRouter Client
```python
class OpenRouterClient:
    model = "mistralai/mistral-7b-instruct:free"

    async def complete(self, prompt: str) -> str:
        # Alternative free model
        ...
```

### Agent LLM Wrapper
```python
class AgentLLM:
    def think(self, context: str) -> str:
        """Generate internal thought"""

    def decide(self, options: List[str]) -> str:
        """Make a decision"""

    def infer(self, intent: str) -> List[str]:
        """Infer implicit aspects"""

    def clarify(self, ambiguity: str) -> str:
        """Generate clarifying question"""
```

---

## Creating Custom Agents

```python
from agents.base import BaseAgent
from eventbus.bus import EventBus

class CustomAgent(BaseAgent):
    agent_type = "custom"

    def __init__(self, name: str, event_bus: EventBus):
        super().__init__(name, event_bus)

    async def process(self, intent_node: IntentNode) -> ProcessResult:
        # Make thinking visible
        self.emit_thought("Analyzing the intent...")

        # Do work
        result = await self.llm.think(intent_node.natural)

        # Make decision visible
        self.emit_decision(
            decision=result,
            confidence=0.85,
            reasoning="Based on structural analysis..."
        )

        return ProcessResult(
            success=True,
            output=result,
            alignment_score=0.9
        )
```

---

## Alignment Scoring

Each agent maintains an alignment score:

```python
alignment_score = weighted_average(
    structural_match * 0.4,    # Graph structure preserved
    semantic_match * 0.3,      # Meaning preserved
    constraint_satisfaction * 0.2,  # All constraints met
    human_validation * 0.1     # Human approved
)
```

Visual representation in UI:

```
Alignment: [████████░░] 82%
           ↑ Green if >80%, Yellow if >50%, Red if <50%
```

---

## Agent Observability

All agent activity is observable through world-class UI components:

### 1. AgentCard Component
Visual cards showing current state with animations:
```
┌─────────────────────────────────────┐
│  [Avatar]  Clarifier      [THINKING]│
│            Agent            badge   │
├─────────────────────────────────────┤
│  💭 Thinking                        │
│  "Analyzing intent structure..."    │ ← Typewriter animation
│  Progress: ████████░░░░ 65%         │
├─────────────────────────────────────┤
│  💡 Decision                        │
│  "User wants REST API"              │
│  Confidence: ██████████░░ 78%       │ ← Spring physics
├─────────────────────────────────────┤
│  Alignment: ████████░░ 82% ↗        │
└─────────────────────────────────────┘
```

### 2. EventStream Component
Real-time feed with filtering and importance indicators:
- Slide-in animations for new events
- Filter by event type (agent/intent/system)
- Dot size/color indicates importance
- Compact and full modes

### 3. FloatingGlassbox
Draggable mini-overlay that pulses when agents are active:
- Activity badge shows active agent count
- Expands to show full state
- Spring physics animations
- Color-coded alignment ring

### 4. AlignmentRing Component
Animated SVG circular visualization:
- Green (>80%) / Amber (50-80%) / Red (<50%)
- Trend indicator (↗ improving, → stable, ↘ declining)
- Animated on score changes

### 5. Haptic Feedback
Physical feedback on iOS/mobile devices:
- `haptics.selection()`: Agent state change
- `haptics.success()`: Task completed
- `haptics.error()`: Agent error
- `haptics.toggle()`: Expand/collapse glassbox

---

## Future Agents

Planned for future development:

| Agent | Purpose |
|-------|---------|
| **Critic** | Challenge assumptions, find edge cases |
| **Historian** | Track evolution patterns, suggest optimizations |
| **Translator** | Convert between representation formats |
| **Negotiator** | Resolve conflicts between competing intents |
| **Guardian** | Security and safety verification |

---

## The Vision

These agents are not replacements for human intelligence. They are **extensions** - making the machine's understanding visible so human and machine can think together.

> The goal is not autonomous AI. The goal is augmented human-machine intelligence with full transparency.

This is the architecture for true alignment - not through training, but through structural verification and continuous co-evolution.
