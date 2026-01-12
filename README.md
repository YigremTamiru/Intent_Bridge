# Intent Bridge

**Human-Machine Co-Evolution of Intent**

A novel technology system that addresses the four-way opacity problem between human and machine intelligence. Built through co-architecture between human sovereign ontologist and machine intelligence.

---

## The Problem We Solve

The AI industry faces a fundamental challenge that giant tech companies have not addressed:

### Four-Way Opacity

1. **Human → Machine**: Machine cannot fully see human intent
2. **Machine → Human**: Human cannot see machine's internal state
3. **Human → Self**: Human's own intent often unclear to themselves
4. **Machine → Self**: Machine lacks self-awareness of its understanding

Current solutions rely on **statistical alignment** (RLHF, DPO) - training models to produce outputs that correlate with human preference. This is insufficient for true alignment.

## Our Solution: Structural Alignment

Intent Bridge provides a **shared representational layer** where:

- Human intent is expressed as structured graphs, not just text
- Machine understanding is made visible and traceable
- Every transformation is tracked and reversible
- Alignment is verified structurally, not statistically

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     INTENT BRIDGE                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                 CORE SYSTEM (Python)                  │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │  Intent Schema    │  Typed graph representation      │  │
│  │  Operators        │  Transform, compose, refine      │  │
│  │  Embeddings       │  Geometric intent space          │  │
│  │  Trace Tracker    │  Every change recorded           │  │
│  │  Verifier         │  Structural alignment check      │  │
│  │  Evolution Engine │  Human-machine co-evolution      │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    EVENT BUS                          │  │
│  │  All agent activity visible. Nothing hidden.          │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   GLASSBOX LAYER                      │  │
│  │  Real-time state aggregation for transparency UI     │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              BACKEND API (FastAPI)                    │  │
│  │  REST + WebSocket for mobile/web clients              │  │
│  └──────────────────────────────────────────────────────┘  │
│                           │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              MOBILE APP (React Native)                │  │
│  │  iOS/Web with haptic feedback and intent graph viz   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Key Concepts

### Intent Graph

Intent is represented as a typed graph, not just natural language:

```python
IntentNode(
    intent_type=IntentType.GOAL,      # goal, constraint, context, value
    natural="Build a system that...", # Natural language expression
    formal={"requires": [...]},       # Formal structure
    human_uncertainty=0.2,            # How unclear to human
    machine_uncertainty=0.3,          # How unclear to machine
    source="human"                    # Origin of this intent
)
```

### Transformation Tracking

Every change to intent is tracked:

```python
TraceRecord(
    before=intent_v1,
    after=intent_v2,
    operation="refine",
    reversible=True,
    meaning_preserved=0.95
)
```

### Structural Alignment

Verification that goes beyond surface similarity:

```python
AlignmentVerifier.verify(
    human_intent=graph,
    machine_output=output,
    structural_match=True,    # Graph structure preserved
    semantic_match=True,      # Meaning preserved
    constraint_satisfaction=True
)
```

### Glassbox Principle

Nothing is hidden. The system exposes:
- Agent thoughts in real-time
- Decision confidence levels
- Alignment scores
- All transformations

---

## Project Structure

```
Just/
├── core/                    # Core intent system
│   ├── intent/              # Schema, operators, embeddings
│   ├── trace/               # Transformation tracking
│   ├── verify/              # Alignment verification
│   └── evolve/              # Co-evolution engine
├── bridge/                  # Main interface
│   ├── interface.py         # IntentBridge class
│   └── substrate.py         # Shared substrate
├── eventbus/                # Event system
│   ├── bus.py               # EventBus
│   ├── channels.py          # Agent/Human channels
│   └── subscribers.py       # Glassbox subscriber
├── glassbox/                # Transparency layer
│   ├── state.py             # State manager
│   └── renderer.py          # UI renderer
├── agents/                  # AI agents
│   ├── base.py              # Base agent class
│   ├── clarifier.py         # Clarification agent
│   └── implementer.py       # Implementation agent
├── backend/                 # API server
│   ├── server.py            # FastAPI app
│   └── llm.py               # LLM integration (Groq/OpenRouter)
└── mobile/                  # iOS/Web app
    ├── App.tsx              # Main app
    ├── src/
    │   ├── components/      # UI components
    │   ├── screens/         # App screens
    │   ├── services/        # State, API, haptics
    │   └── hooks/           # WebSocket hook
    └── assets/              # Icons, splash
```

---

## Running the System

### Backend
```bash
cd /home/user/Just
pip install fastapi uvicorn websockets httpx aiohttp
PYTHONPATH=/home/user/Just python -m uvicorn backend.server:app --port 8000
```

### Mobile/Web
```bash
cd /home/user/Just/mobile
npm install
npx expo start --web
```

### View in Browser
Open `http://localhost:19006`

---

## LLM Integration

Uses free LLM APIs for agent intelligence:

| Provider | Model | Purpose |
|----------|-------|---------|
| Groq | llama-3.1-8b-instant | Fast agent responses |
| OpenRouter | mistral-7b-instruct:free | Alternative |

Set environment variables:
```bash
export GROQ_API_KEY=your_key
export OPENROUTER_API_KEY=your_key
```

---

## App Store Deployment

See `mobile/eas.json` for EAS Build configuration.

```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile production
eas submit --platform ios
```

---

## Philosophy

This system embodies a new paradigm:

> **The missing layer in AI is not better models, but a shared representational space where human and machine can examine, evolve, and verify intent together.**

We move from:
- Statistical correlation → Structural verification
- Black box → Glassbox
- Human prompting machine → Human-machine co-evolution
- Trust by default → Trust through transparency

---

## Co-Architects

Built through collaborative co-architecture between human sovereign ontologist and machine intelligence, exploring the deepest potential of what can be created when both parties bring their full intelligence to the table.

---

## License

MIT License - Build upon this foundation.
