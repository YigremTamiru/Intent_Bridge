# Glossary

**Terminology of Intent Bridge**

This glossary defines the key terms used throughout the Intent Bridge project. Understanding these concepts is essential for contributors and users.

---

## Core Concepts

### Intent
The purpose, goal, or desire that a human wants to achieve through machine assistance. Intent is more than a request - it includes constraints, context, values, and implications.

### Intent Node
A single atomic unit of intent within an Intent Graph. Each node has:
- Type (goal, constraint, context, value)
- Natural language expression
- Formal structure
- Uncertainty levels
- Source (human or machine)

### Intent Graph
A directed graph representing complete intent. Nodes are intent units; edges are relationships (requires, conflicts, supports, etc.). The graph captures both explicit and inferred intent.

### Intent Type
Classification of intent nodes:
- **Goal**: What the human wants to achieve
- **Constraint**: Limitations or requirements that must be satisfied
- **Context**: Background information relevant to interpretation
- **Value**: Underlying principles guiding decisions

### Relation Type
Types of edges in the Intent Graph:
- **Requires**: One intent depends on another
- **Conflicts**: Two intents cannot both be satisfied
- **Supports**: One intent helps achieve another
- **Derives**: One intent is inferred from another
- **Refines**: One intent is a more detailed version of another

---

## Alignment Concepts

### Alignment
The degree to which machine understanding and action match human intent. In Intent Bridge, alignment is measured structurally, not statistically.

### Structural Alignment
Verification of alignment through graph-theoretic properties rather than statistical measures. Checks for isomorphism, coverage, constraint satisfaction.

### Statistical Alignment
Traditional approach using vector similarity, perplexity, or preference models. Intent Bridge considers this insufficient for reliable alignment.

### Four-Way Opacity
The fundamental problem we address:
1. Human → Machine opacity (machine can't see human intent)
2. Machine → Human opacity (human can't see machine state)
3. Human → Self opacity (human unclear about own intent)
4. Machine → Self opacity (machine lacks self-awareness)

### Opacity Score
Quantitative measure of opacity per intent node. Combination of human uncertainty and machine uncertainty. Lower is better.

### Clarity Score
Inverse of opacity. Measures how clear and well-understood the intent is. Sessions aim to increase clarity.

---

## Transformation Concepts

### Transformation
Any operation that changes intent representation. Includes clarification, decomposition, refinement, inference.

### Trace Chain
Linked list of all transformations applied to intent. Enables replay, rollback, and drift analysis.

### Trace Record
Single entry in a trace chain capturing:
- Before state
- After state
- Operation type
- Agent responsible
- Reversibility flag
- Meaning preservation score

### Meaning Drift
Gradual change in intent meaning through transformations. Detected by analyzing trace chains.

### Reversibility
Property of transformations. Reversible transforms can be undone to restore previous state.

---

## Co-Evolution Concepts

### Co-Evolution
The process by which human and machine understanding evolve together through iteration. Neither party dominates; understanding emerges collaboratively.

### Evolution Phase
Stage of the co-evolution process:
- **Capture**: Initial intent expression
- **Clarification**: Resolving ambiguity
- **Refinement**: Iterating on details
- **Verification**: Checking alignment
- **Completion**: Session concluded

### Evolution Session
A single co-evolution interaction from initial intent to completion or abandonment.

### Evolution State
Complete snapshot of session state including intent graph, phase, uncertainty points, and history.

### Uncertainty Point
A location in the intent graph where ambiguity exists. Flagged for clarification during co-evolution.

---

## Agent Concepts

### Agent
An AI component that processes intent and makes it visible through the event bus. Agents follow transparency principles.

### Agent Type
Classification of agents by function:
- **Clarifier**: Resolves ambiguity
- **Verifier**: Checks alignment
- **Implementer**: Transforms to action
- **Synthesizer**: Combines intents

### Agent State
Current status of an agent:
- **Idle**: Ready, not active
- **Thinking**: Processing input
- **Deciding**: Making a choice
- **Acting**: Executing action
- **Waiting**: Awaiting input
- **Error**: Encountered problem
- **Complete**: Task finished

### Agent Thought
Internal reasoning of an agent made visible through the event bus. Part of the Glassbox Principle.

### Agent Decision
Choice made by an agent, including reasoning, made visible through the event bus.

---

## Transparency Concepts

### Glassbox
The transparency layer that makes all system state observable. Named for being the opposite of a "black box."

### Glassbox Principle
Core principle: nothing is hidden. All agent activity, intent state, and transformations are visible to the human.

### Event Bus
Central communication system. All component interactions flow through the bus, making them observable.

### Event
A single occurrence in the system (thought, decision, transformation) published to the event bus.

### Event Type
Classification of events (agent_thought, intent_created, alignment_checked, etc.).

---

## Verification Concepts

### Verification
Process of checking that machine output aligns with human intent.

### Verification Result
Outcome of verification including:
- Status (verified, partial, failed)
- Coverage score
- Uncovered nodes
- Constraint violations
- Confidence level

### Coverage
Proportion of intent nodes addressed by the output. 1.0 means all intent is covered.

### Constraint Satisfaction
Whether all constraint nodes in the intent graph are satisfied by the output.

### Structural Match
Graph-theoretic comparison between intent structure and output structure.

---

## UI Concepts

### Alignment Ring
Circular visual indicator showing overall alignment score. Color-coded (green/yellow/red).

### Intent Graph Visualization
Visual representation of intent nodes and edges. Allows exploration of intent structure.

### Floating Glassbox
Draggable overlay window providing always-visible transparency into system state.

### Haptic Feedback
Physical vibration patterns on mobile devices communicating system state changes.

### Agent Avatar
Visual representation of an agent showing type and current state.

---

## Technical Terms

### LLM (Large Language Model)
AI model used for natural language understanding and generation. Intent Bridge uses LLMs for inference but verifies their output structurally.

### WebSocket
Protocol for real-time bidirectional communication. Used for live glassbox updates.

### FastAPI
Python web framework used for the Intent Bridge backend API.

### React Native
Framework for cross-platform mobile app development. Used for the Intent Bridge mobile app.

### Zustand
State management library for React. Used in the mobile app.

### Expo
Platform for React Native development. Used for building and deploying the mobile app.

---

## Abbreviations

| Abbr | Full Term |
|------|-----------|
| API | Application Programming Interface |
| CORS | Cross-Origin Resource Sharing |
| E2E | End-to-End |
| LLM | Large Language Model |
| MIT | Massachusetts Institute of Technology (license) |
| PR | Pull Request |
| RFC | Request for Comments |
| UI | User Interface |
| UX | User Experience |
| WS | WebSocket |

---

## Related Terms (Not Intent Bridge-Specific)

### RLHF
Reinforcement Learning from Human Feedback. A technique for training AI models. Intent Bridge considers this insufficient alone.

### DPO
Direct Preference Optimization. Another training technique. Also considered insufficient alone by Intent Bridge.

### Prompt Engineering
The practice of crafting effective prompts for LLMs. Intent Bridge aims to make this more structured.

### Guardrails
Output filtering for AI systems. Intent Bridge focuses on input alignment rather than output filtering.

---

**This glossary is living documentation.** Submit a PR to add or clarify terms.
