# Support

**Getting Help with Intent Bridge**

---

## Before Asking for Help

Please check these resources first:

1. **[README.md](README.md)** - Overview and quick start
2. **[FAQ.md](FAQ.md)** - Common questions answered
3. **[GLOSSARY.md](GLOSSARY.md)** - Term definitions
4. **[ARCHITECTURE.md](ARCHITECTURE.md)** - Technical details
5. **[Existing Issues](../../issues)** - Someone may have asked already

---

## Getting Help

### GitHub Issues

For bugs and feature requests:

1. **Search existing issues** first
2. Use issue templates if available
3. Provide:
   - Clear description
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment details

[Open an Issue](../../issues/new)

### GitHub Discussions

For questions and community discussion:

- General questions
- Best practices
- Show and tell
- Ideas and brainstorming

[Join Discussions](../../discussions)

### Documentation

Most questions are answered in our docs:

| Document | Content |
|----------|---------|
| [README.md](README.md) | Getting started |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical design |
| [AGENTS.md](AGENTS.md) | Agent system |
| [FAQ.md](FAQ.md) | Common questions |
| [GLOSSARY.md](GLOSSARY.md) | Terminology |

---

## What Makes a Good Question

### Do Include

- What you're trying to accomplish
- What you've already tried
- Error messages (full text)
- Environment details:
  - OS and version
  - Python version
  - Node version
  - Intent Bridge version

### Don't Include

- Sensitive data or credentials
- Extremely long logs (use gist)
- Screenshots of text (copy/paste instead)
- Multiple unrelated questions

### Example Good Question

```markdown
## Problem
When I try to start a session, I get an alignment score of 0.

## Expected
Alignment should start at 1.0 for a new session.

## Steps to Reproduce
1. Start backend with `python -m uvicorn backend.server:app`
2. Open mobile app
3. Create session with "Build a simple API"
4. Observe alignment ring shows 0%

## Environment
- macOS 14.0
- Python 3.11.4
- Node 18.17.0
- Intent Bridge 0.1.0

## Logs
[Backend logs showing relevant errors]
```

---

## Response Times

This is an open source project maintained by volunteers.

| Severity | Target Response |
|----------|-----------------|
| Security issues | 48 hours |
| Critical bugs | 1 week |
| Regular issues | Best effort |
| Feature requests | Best effort |

We appreciate your patience.

---

## Commercial Support

Intent Bridge is open source and free. Commercial support options may be available in the future.

For organizations requiring:
- Priority support
- Custom development
- Training or consulting
- SLA guarantees

Contact: [To be determined]

---

## Contributing to Support

Help others:

1. **Answer questions** in Discussions
2. **Triage issues** (reproduce, clarify)
3. **Improve documentation** (PR welcome)
4. **Write tutorials** (community content)

See [CONTRIBUTING.md](CONTRIBUTING.md) for recognition.

---

## Bug Bounty

Currently no formal bug bounty program. Security issues are handled per [SECURITY.md](SECURITY.md).

Researchers who follow responsible disclosure are recognized publicly.

---

## Code of Conduct

All support interactions are governed by our [Code of Conduct](CODE_OF_CONDUCT.md).

Be respectful. We're all here to help each other.

---

## Self-Service Resources

### Debugging Tips

```bash
# Check backend logs
PYTHONPATH=. python -m uvicorn backend.server:app --log-level debug

# Check mobile logs
npx expo start --clear

# Test API directly
curl http://localhost:8090/health
```

### Common Fixes

| Issue | Fix |
|-------|-----|
| Import errors | Set `PYTHONPATH=/path/to/intent-bridge` |
| Connection refused | Ensure backend is running |
| CORS errors | Check backend CORS config |
| API key errors | Set environment variables |

---

## Stay Updated

- **Watch** this repository for updates
- **Star** to show support
- Check **Releases** for new versions
- Read **CHANGELOG.md** for changes

---

**Remember**: Every question helps improve the project. Don't hesitate to ask.
