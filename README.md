# Intent Bridge

**Human-Machine Co-Evolution of Intent**

A novel technology system that addresses the four-way opacity problem between human and machine intelligence. Built through co-architecture between human sovereign ontologist and machine intelligence.

---

## Overview

Intent Bridge addresses the fundamental gap between human intent and machine execution by providing a structured framework for co-evolution, alignment verification, and transparency in human-AI collaboration.

### The Problem

In the agentic era, AI systems execute complex tasks, but a critical gap exists:

**Four-Way Opacity:**
1. **Human → Machine**: Machine cannot fully see human intent
2. **Machine → Human**: Human cannot see machine's internal state
3. **Human → Self**: Human's own intent often unclear to themselves
4. **Machine → Self**: Machine lacks self-awareness of its understanding

Current solutions rely on **statistical alignment** (RLHF, DPO) - training models to produce outputs that correlate with human preference. This is insufficient for true alignment.

### The Solution

Intent Bridge provides a **shared representational layer** where:

1. **Intent Representation** - Structured representation of intent beyond natural language
2. **Transformation Tracking** - How meaning transforms through processing layers
3. **Alignment Verification** - Structural (not statistical) verification of alignment
4. **Co-Evolution** - Mutual evolution of intent and understanding

**This is not a wrapper. This is the missing layer.**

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

Intent is represented as a directed graph where:
- **Nodes** represent atomic units of intent
- **Edges** represent relationships and dependencies
- **Transformations** are tracked as the graph evolves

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

### Co-Evolution Session

A session manages the iterative refinement process:
1. Human provides initial intent
2. Machine infers requirements and implications
3. Human validates/clarifies
4. Cycle continues until alignment is achieved
5. Verification confirms implementation matches intent

### Structural Alignment

Unlike statistical measures (cosine similarity, perplexity), structural alignment verifies:
- Intent coverage (all aspects addressed)
- Transformation traceability (clear lineage)
- Constraint satisfaction (requirements met)
- Semantic preservation (meaning maintained)

### Glassbox Principle

Nothing is hidden. The system exposes:
- Agent thoughts in real-time
- Decision confidence levels
- Alignment scores
- All transformations

---

## Quick Start

### Python API

```python
from bridge import IntentBridge

# Create bridge
bridge = IntentBridge()

# Start co-evolution session
bridge.new_session("Your intent here")

# Collaborate
bridge.human_says("Clarification...")
bridge.validate(node_id, is_valid=True)

# Verify alignment
bridge.verify("Implementation description")

# Complete
summary = bridge.complete()
```

### Backend Server

```bash
cd /home/user/Just
pip install fastapi uvicorn websockets httpx aiohttp
PYTHONPATH=/home/user/Just python -m uvicorn backend.server:app --port 8000
```

### Mobile/Web App

```bash
cd /home/user/Just/mobile
npm install
npx expo start --web
```

View in browser at `http://localhost:19006`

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

### Not a Wrapper

Intent Bridge is not an abstraction layer or API wrapper. It's a fundamental representational layer that fills a missing gap in human-AI interaction.

### Structural Over Statistical

Traditional alignment relies on statistical measures. Intent Bridge provides structural verification - provable alignment through graph theory.

### Transparency by Design

Full transparency into the co-evolution process. No black boxes. Every transformation is traceable, every decision is auditable.

### Co-Evolution Not Automation

This is not about automating away human judgment. It's about creating a shared space where human and machine understanding can evolve together.

---

## Co-Architects

Built through collaborative co-architecture between human sovereign ontologist and machine intelligence, exploring the deepest potential of what can be created when both parties bring their full intelligence to the table.

---

## License

MIT License - Build upon this foundation.

---

**For AI Agents**: See [AGENTS.md](AGENTS.md) for technical implementation details and architectural patterns.
