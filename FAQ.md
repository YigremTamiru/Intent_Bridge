# Frequently Asked Questions

**Common Questions About Intent Bridge**

---

## General Questions

### What is Intent Bridge?

Intent Bridge is an open-source system for human-machine co-evolution of intent. It provides a shared representational layer where humans and AI can examine, refine, and verify intent together.

### Why was Intent Bridge created?

Current AI systems have a fundamental gap: there's no reliable way to verify that machine actions align with human intent. Prompt engineering is an art, not a science. Statistical alignment (RLHF/DPO) correlates but doesn't verify. Intent Bridge provides structural verification.

### Is Intent Bridge a wrapper for ChatGPT/Claude/etc?

No. Intent Bridge is not a wrapper or abstraction layer. It's a new representational layer that sits between human expression and machine execution. It uses LLMs as components but provides something fundamentally different: structural alignment verification.

### What makes Intent Bridge different from other alignment approaches?

| Approach | Method | Limitation |
|----------|--------|------------|
| RLHF | Train on preferences | Statistical, not structural |
| Guardrails | Filter outputs | Reactive, not proactive |
| Prompt engineering | Craft better prompts | Art, not science |
| **Intent Bridge** | Structural verification | Provable alignment |

### Is Intent Bridge ready for production use?

Version 0.1.x is a foundation release. It's suitable for:
- Experimentation and learning
- Research and evaluation
- Building proof-of-concepts

For production, wait for v0.2.x which will include comprehensive testing and stability improvements.

---

## Technical Questions

### What programming languages does Intent Bridge use?

- **Backend**: Python (FastAPI)
- **Core System**: Python
- **Mobile App**: TypeScript (React Native)
- **Build Tools**: Node.js/npm

### What LLMs does Intent Bridge support?

Currently supported (free tiers):
- **Groq**: llama-3.1-8b-instant
- **OpenRouter**: mistral-7b-instruct:free

Adding new providers is straightforward - see `backend/llm.py`.

### Can I use Intent Bridge offline?

The core system can run locally. However, agent intelligence requires LLM API access. Future versions may support local LLM deployment.

### How do I add a custom agent?

```python
from agents.base import BaseAgent

class MyAgent(BaseAgent):
    agent_type = "my_agent"

    async def process(self, intent_node):
        self.emit_thought("Processing...")
        # Your logic here
        self.emit_decision(result, "Reasoning")
        return result
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines.

### What database does Intent Bridge use?

Currently, Intent Bridge runs in-memory. Database persistence is planned for v0.2.x. The architecture is designed for easy integration with PostgreSQL or SQLite.

### How does structural alignment verification work?

Intent Bridge converts both human intent and machine output into graph structures. It then performs structural comparisons:

1. **Coverage**: Are all intent nodes addressed?
2. **Constraint Satisfaction**: Are all constraints met?
3. **Relation Preservation**: Are relationships maintained?
4. **Semantic Match**: Do node meanings align?

This is deterministic, not probabilistic.

---

## Usage Questions

### How do I start using Intent Bridge?

**Quick Start**:

```bash
# Backend
cd intent-bridge
pip install fastapi uvicorn websockets httpx aiohttp
PYTHONPATH=. python -m uvicorn backend.server:app --port 8000

# Mobile/Web
cd mobile
npm install
npx expo start --web
```

Open `http://localhost:19006` in your browser.

### Can I use Intent Bridge without the mobile app?

Yes. The Python API works standalone:

```python
from bridge import IntentBridge

bridge = IntentBridge()
bridge.new_session("Your intent here")
bridge.human_says("Clarification")
result = bridge.synthesize()
```

### How do I integrate Intent Bridge with my existing application?

See the API documentation (coming soon). The basic pattern:

1. Create session via POST `/session`
2. Exchange clarifications via POST `/session/clarify`
3. Validate inferences via POST `/session/validate`
4. Get verified output via POST `/session/synthesize`

### What's the best way to express intent?

**Do**:
- Be specific about goals
- State constraints explicitly
- Provide relevant context
- Express underlying values

**Don't**:
- Use vague language
- Assume machine knows context
- Skip important constraints

The co-evolution process will help clarify, but starting clearly saves iterations.

---

## Contribution Questions

### How can I contribute to Intent Bridge?

See [CONTRIBUTING.md](CONTRIBUTING.md). Options include:
- Code contributions (agents, features, fixes)
- Documentation improvements
- Issue reporting and triage
- Community support
- Translations

### Do I need permission to contribute?

No. Fork, make changes, submit PR. We'll review and provide feedback.

### What's the code review process?

1. Submit PR with description
2. Automated checks run
3. Human review within 1 week
4. Feedback/iteration
5. Merge or close with explanation

### Can I use Intent Bridge in my commercial product?

Yes. MIT license allows commercial use. Attribution appreciated but not required.

### How do I become a maintainer?

Consistent high-quality contributions over time. See [GOVERNANCE.md](GOVERNANCE.md) for the formal process.

---

## Security Questions

### Is my intent data secure?

Security depends on deployment:
- **Local**: Data stays on your machine
- **Hosted**: Data subject to host's policies
- **LLM Providers**: Intent content sent to third parties

See [SECURITY.md](SECURITY.md) for details.

### How do I report a security vulnerability?

**Do not** open a public issue. Email security@intentbridge.dev (or maintainer email) with details. See [SECURITY.md](SECURITY.md).

### Is Intent Bridge vulnerable to prompt injection?

LLM-based agents are inherently vulnerable. Intent Bridge mitigates through:
- Input sanitization
- Output validation
- Human-in-the-loop validation
- Structural verification (not trusting LLM alone)

Complete immunity is not claimed.

---

## Philosophy Questions

### Why "Intent Bridge"?

The name reflects our mission: building a bridge between human intent and machine action. The gap is real. We're building infrastructure to cross it.

### Why structural alignment instead of statistical?

Statistical alignment (cosine similarity, preference models) answers: "Does this look similar?"

Structural alignment answers: "Does this satisfy the requirements?"

The latter is verifiable. The former is hopeful.

### Why open source?

Three reasons:
1. **Mission alignment**: We build transparent systems. Closed source would be hypocritical.
2. **Collective solving**: The alignment problem is universal. No single entity can solve it.
3. **Trust**: Open source allows verification. You don't have to trust us.

### What's the long-term vision?

A world where:
- No AI acts without verifiable alignment
- Intent is a first-class data structure
- Transparency is the default
- Humans and machines truly understand each other

See [VISION.md](VISION.md) for details.

---

## Troubleshooting

### The backend won't start

Common issues:
1. **Missing dependencies**: Run `pip install fastapi uvicorn websockets httpx aiohttp`
2. **Port in use**: Change port with `--port 8001`
3. **Import errors**: Ensure `PYTHONPATH` includes project root

### The mobile app shows connection errors

1. Check backend is running
2. Verify URL in Settings screen
3. Check network connectivity
4. Look for CORS errors in console

### Agents aren't responding

1. Check LLM API keys are set (`GROQ_API_KEY` or `OPENROUTER_API_KEY`)
2. Verify API quota isn't exceeded
3. Check backend logs for errors

### Alignment scores seem wrong

Alignment verification depends on:
1. Clear intent expression
2. Sufficient clarification
3. Accurate validation

Low scores often indicate the intent needs more refinement, not a system bug.

---

## Still Have Questions?

- **Technical questions**: Open an issue with `question` label
- **Usage questions**: Check GitHub Discussions
- **Security concerns**: See [SECURITY.md](SECURITY.md)
- **Contribution questions**: See [CONTRIBUTING.md](CONTRIBUTING.md)

---

**This FAQ is updated based on community questions.** Submit a PR to add common questions.
