# Contributing to Intent Bridge

**Welcome, Co-Architect.**

Intent Bridge is built on the belief that human-machine alignment is too important to be solved by any single entity. We need collective intelligence - diverse perspectives, domain expertise, and creative solutions.

This document guides you in contributing to the foundation of transparent human-AI co-evolution.

---

## Philosophy

Before contributing code, understand our principles:

### 1. Glassbox Over Blackbox
Every contribution should maintain or enhance transparency. If your code makes the system more opaque, it doesn't belong here.

### 2. Structural Over Statistical
We verify alignment through structure, not statistics. Contributions that rely solely on similarity scores or probabilistic measures need structural grounding.

### 3. Co-Evolution Over Automation
We're not building autonomous AI. We're building tools for human-machine collaboration. Always preserve human agency.

### 4. Simplicity Over Complexity
The best contribution is one that solves a complex problem simply. Avoid over-engineering.

---

## Ways to Contribute

### 1. New Agents
Create specialized agents for specific domains:

```python
# agents/your_agent.py
from agents.base import BaseAgent

class YourDomainAgent(BaseAgent):
    """
    Agent for [your domain] that:
    - Does X
    - Provides Y visibility
    - Maintains Z alignment
    """
    agent_type = "your_domain"

    async def process(self, intent_node):
        # Your implementation
        # Remember: emit_thought() for transparency
        pass
```

**Requirements:**
- Must emit thoughts/decisions through event bus
- Must maintain alignment scoring
- Must be fully visible in glassbox

### 2. Intent Schemas
Extend the intent representation for new domains:

```python
# core/intent/schemas/your_domain.py
from core.intent.schema import IntentType

class YourDomainIntentType(IntentType):
    REQUIREMENT = "requirement"
    SPECIFICATION = "specification"
    # Your domain-specific intent types
```

### 3. Verifiers
Create new structural alignment verification methods:

```python
# core/verify/your_verifier.py
from core.verify.verifier import AlignmentVerifier

class YourVerifier(AlignmentVerifier):
    """
    Verifies alignment through [your method].
    """

    def verify(self, intent_graph, output):
        # Structural verification logic
        pass
```

### 4. UI Components
Extend the mobile/web interface:

```typescript
// mobile/src/components/YourComponent.tsx
export const YourComponent: React.FC<Props> = ({ ... }) => {
  // Must follow theme system
  // Must be accessible
  // Must work on all platforms
};
```

### 5. Documentation
- Improve existing documentation
- Add examples and tutorials
- Translate to other languages
- Write architectural decision records

### 6. Research
- Formal proofs of alignment properties
- Benchmarks and evaluations
- Academic papers referencing Intent Bridge

---

## Contribution Process

### Step 1: Find or Create an Issue
- Check existing issues for something to work on
- Create a new issue describing your proposed contribution
- Wait for maintainer feedback before major work

### Step 2: Fork and Branch
```bash
git fork intent-bridge
git checkout -b feature/your-feature
```

Branch naming:
- `feature/` - New functionality
- `fix/` - Bug fixes
- `docs/` - Documentation
- `agent/` - New agents
- `schema/` - Intent schema extensions

### Step 3: Develop
```bash
# Backend
cd /path/to/intent-bridge
pip install -r requirements.txt
PYTHONPATH=. pytest

# Mobile
cd mobile
npm install
npm test
```

**Code Standards:**
- Python: Follow PEP 8, type hints required
- TypeScript: Strict mode, no `any` types
- All code must have docstrings/comments explaining "why"

### Step 4: Test
- Unit tests for all new functionality
- Integration tests for cross-component changes
- Manual testing of UI changes

### Step 5: Submit Pull Request
```markdown
## Description
[What does this PR do?]

## Alignment Impact
[How does this affect human-machine alignment?]

## Transparency
[How is this visible in the glassbox?]

## Testing
[How was this tested?]
```

---

## Architecture Guidelines

### Adding to Core System
The core system (`core/`) is the foundation. Changes here affect everything.

```
core/
├── intent/      # Intent representation - most stable
├── trace/       # Transformation tracking - stable
├── verify/      # Alignment verification - open to extension
└── evolve/      # Co-evolution engine - open to extension
```

### Adding Agents
Agents are the most extensible part. Follow the pattern:

1. Inherit from `BaseAgent`
2. Implement `process()` method
3. Use `emit_thought()` and `emit_decision()` for transparency
4. Register with event bus

### Adding UI Components
All UI components must:
- Use the theme system (`src/theme.ts`)
- Support dark mode
- Include haptic feedback for interactions
- Be accessible (screen reader compatible)

---

## Code of Conduct

### Be Respectful
We're building technology for human-machine alignment. Start with human-human alignment.

### Be Constructive
Critique ideas, not people. Every PR review should help the contributor grow.

### Be Transparent
Like our system, be transparent in your intentions and reasoning.

### Be Patient
Good alignment takes time. Rushed contributions often miss edge cases.

---

## Recognition

Contributors are recognized in:
- `CONTRIBUTORS.md` file
- Release notes
- Annual contributor acknowledgment

Significant contributors may be invited as maintainers.

---

## Questions?

- Open an issue with the `question` label
- Join discussions in the Discussions tab
- Reach out to maintainers

---

**Remember: Every line of code you contribute helps solve one of the most important problems of our time - ensuring humans and machines can truly understand each other.**

Welcome to the bridge.
