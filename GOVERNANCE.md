# Governance

**How Intent Bridge Makes Decisions**

This document describes how the Intent Bridge project is governed. Like the system itself, our governance emphasizes transparency, collaboration, and structural clarity.

---

## Principles

### 1. Meritocracy
Influence is earned through contribution. Code, documentation, community support, and ideas all count.

### 2. Transparency
All decisions are made in public. No private channels for project decisions.

### 3. Consensus-Seeking
We seek agreement through discussion. Voting is a last resort.

### 4. Reversibility
Most decisions can be reversed. We bias toward action, then iterate.

### 5. Minimal Hierarchy
Flat structure by default. Hierarchy only where necessary for efficiency.

---

## Roles

### Contributors
Anyone who contributes to the project:
- Code, documentation, translations
- Issue reports, feature suggestions
- Community support, evangelism

**Rights**:
- Submit issues and PRs
- Participate in discussions
- Vote in community decisions

### Committers
Contributors with demonstrated track record:
- Multiple merged PRs
- Consistent quality
- Understanding of project values

**Rights**:
- Merge PRs to non-protected branches
- Triage issues
- Mentor new contributors

**Responsibilities**:
- Review PRs in a timely manner
- Maintain code quality
- Support the community

### Maintainers
Committers who take ownership of specific areas:
- Core System Maintainer
- Mobile App Maintainer
- Documentation Maintainer
- Security Maintainer

**Rights**:
- Merge to protected branches in their area
- Make architectural decisions for their area
- Represent the project

**Responsibilities**:
- Long-term stewardship of their area
- Ensure roadmap progress
- Final say on technical disputes (within area)

### Project Lead
Overall coordinator and tiebreaker:
- Sets vision and direction
- Resolves cross-area conflicts
- Represents project externally
- Emergency decision authority

**Constraints**:
- Must document reasoning for decisions
- Can be overruled by supermajority of maintainers
- Must act in project's best interest

---

## Decision Making

### Types of Decisions

| Type | Process | Who Decides |
|------|---------|-------------|
| Bug fixes | PR review | Any committer |
| Minor features | PR review + discussion | Area maintainer |
| Major features | RFC process | Maintainers consensus |
| Architecture changes | RFC + implementation | All maintainers |
| Governance changes | Proposal + vote | All contributors |

### RFC Process

For significant changes:

1. **Propose**: Open RFC issue with template
2. **Discuss**: 2-week discussion period
3. **Revise**: Update based on feedback
4. **Decide**: Maintainers reach consensus or vote
5. **Implement**: Merge RFC, begin implementation

RFC Template:
```markdown
## Summary
[One paragraph]

## Motivation
[Why is this needed?]

## Design
[Technical details]

## Alternatives
[What else was considered?]

## Impact
[What changes for users/contributors?]
```

### Consensus Process

1. Discussion until no strong objections
2. If objections remain, attempt compromise
3. If compromise fails, formal vote
4. Supermajority (2/3) required for major decisions
5. Simple majority for minor decisions

### Emergency Decisions

In emergencies (security, legal, infrastructure):
- Project lead can act immediately
- Must document and explain within 48 hours
- Maintainers can review and reverse

---

## Becoming a Committer

### Criteria
- 5+ merged PRs
- Consistent quality and style
- Understanding of project values
- Positive community interactions
- Vouched by existing committer

### Process
1. Existing committer nominates
2. Nomination reviewed by maintainers
3. 1-week comment period
4. Consensus approval

### Stepping Down
Committers may become inactive or step down:
- Emeritus status after 6 months inactivity
- Can be reinstated on request
- Contributions remain credited

---

## Becoming a Maintainer

### Criteria
- Committer for 6+ months
- Deep knowledge of project area
- Track record of good decisions
- Time commitment available
- Trust of existing maintainers

### Process
1. Self-nomination or maintainer nomination
2. Written commitment to responsibilities
3. Existing maintainers vote (consensus)
4. 1-month trial period

### Removing a Maintainer
Only for serious violations:
- Code of Conduct violations
- Sustained negligence
- Acting against project interests

Process:
- Any maintainer can raise concern
- Private discussion first
- If unresolved, vote (2/3 to remove)
- Appeal to project lead

---

## Project Lead Selection

### Current Lead
[To be determined by founding contributors]

### Selection Process
When a new lead is needed:
1. Nominations from maintainers
2. Candidates present vision
3. 2-week discussion
4. Maintainers vote (ranked choice)
5. Community ratification

### Term
- No fixed term
- Can step down at any time
- Can be replaced by maintainer supermajority

---

## Working Groups

For focused initiatives, working groups may form:

### Creation
- Any contributor can propose
- 3+ interested contributors required
- Maintainer sponsor required
- Charter must define scope and duration

### Operation
- Self-organizing within charter
- Regular reports to maintainers
- Can make decisions within scope

### Examples
- Security Working Group
- Mobile Working Group
- Documentation Working Group
- Research Working Group

---

## Communication

### Official Channels
- GitHub Issues: Bug reports, feature requests
- GitHub Discussions: General discussion
- GitHub PRs: Code review

### Decision Records
All significant decisions are recorded:
- Issue/PR with discussion
- Decision document (for major changes)
- Changelog entry

### Transparency
- No private mailing lists for decisions
- No secret votes
- Meeting notes published (if meetings held)

---

## Amendments

This governance document can be changed:

### Process
1. Propose change as PR to GOVERNANCE.md
2. 2-week discussion period
3. All contributors can vote
4. 2/3 majority to approve
5. Changes take effect immediately

### Immutable Principles
Cannot be changed without project restart:
- Open source license (MIT)
- Transparency commitment
- Code of Conduct existence

---

## Conflict Resolution

### Technical Conflicts
1. Discussion on issue/PR
2. Area maintainer decides
3. Appeal to project lead
4. Maintainer vote (final)

### Personal Conflicts
1. Private mediation attempt
2. Code of Conduct process
3. Maintainer review
4. Sanctions if needed

### Forks
Contributors always have the right to fork:
- MIT license guarantees this
- No hard feelings
- May eventually re-merge

---

## Credits

This governance model draws inspiration from:
- Apache Software Foundation
- Rust Project
- Python PEPs
- Open source best practices

---

**Governance serves the mission**. If these rules ever hinder human-machine alignment, they should be changed.
