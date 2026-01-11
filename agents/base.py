"""
Base Agent

The foundation for agents that work with the Intent Bridge.
Agents in this system are not autonomous executors.
They are collaborative partners in the co-evolution process.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional
from enum import Enum
from uuid import uuid4

from ..bridge.interface import IntentBridge
from ..core.intent.schema import IntentGraph, IntentNode


class AgentCapability(Enum):
    """What an agent can do."""
    CLARIFY = "clarify"         # Help clarify human intent
    INFER = "infer"             # Make inferences about intent
    IMPLEMENT = "implement"      # Transform intent into implementation
    VERIFY = "verify"           # Verify alignment
    EXPLORE = "explore"         # Explore alternative interpretations


@dataclass
class AgentAction:
    """An action taken by an agent."""
    id: str = field(default_factory=lambda: str(uuid4()))
    agent_id: str = ""
    capability: AgentCapability = AgentCapability.CLARIFY
    input_state: Dict[str, Any] = field(default_factory=dict)
    output_state: Dict[str, Any] = field(default_factory=dict)
    rationale: str = ""
    confidence: float = 0.0


class BaseAgent(ABC):
    """
    Base class for Intent Bridge agents.

    Agents:
    - Work through the bridge, not around it
    - Make their reasoning visible
    - Seek validation for uncertain inferences
    - Track alignment throughout their actions
    """

    def __init__(self, name: str, capabilities: List[AgentCapability]):
        self.id = str(uuid4())
        self.name = name
        self.capabilities = capabilities
        self.bridge: Optional[IntentBridge] = None
        self.action_history: List[AgentAction] = []

    def connect_to_bridge(self, bridge: IntentBridge):
        """Connect this agent to an Intent Bridge."""
        self.bridge = bridge

    @abstractmethod
    def process(self, input_data: Any) -> Any:
        """
        Process input through the agent.
        Must be implemented by subclasses.
        """
        pass

    def can_do(self, capability: AgentCapability) -> bool:
        """Check if agent has a capability."""
        return capability in self.capabilities

    def record_action(
        self,
        capability: AgentCapability,
        input_state: Dict[str, Any],
        output_state: Dict[str, Any],
        rationale: str,
        confidence: float
    ) -> AgentAction:
        """Record an action taken by the agent."""
        action = AgentAction(
            agent_id=self.id,
            capability=capability,
            input_state=input_state,
            output_state=output_state,
            rationale=rationale,
            confidence=confidence
        )
        self.action_history.append(action)
        return action

    def get_status(self) -> Dict[str, Any]:
        """Get agent status."""
        return {
            "id": self.id,
            "name": self.name,
            "capabilities": [c.value for c in self.capabilities],
            "connected": self.bridge is not None,
            "actions_taken": len(self.action_history)
        }


class AgentOrchestrator:
    """
    Orchestrates multiple agents working through the bridge.
    Ensures agents collaborate rather than conflict.
    """

    def __init__(self, bridge: IntentBridge):
        self.bridge = bridge
        self.agents: Dict[str, BaseAgent] = {}

    def register_agent(self, agent: BaseAgent):
        """Register an agent with the orchestrator."""
        agent.connect_to_bridge(self.bridge)
        self.agents[agent.id] = agent

    def find_agent_for(self, capability: AgentCapability) -> Optional[BaseAgent]:
        """Find an agent with the given capability."""
        for agent in self.agents.values():
            if agent.can_do(capability):
                return agent
        return None

    def get_all_capabilities(self) -> List[AgentCapability]:
        """Get all capabilities across registered agents."""
        capabilities = set()
        for agent in self.agents.values():
            capabilities.update(agent.capabilities)
        return list(capabilities)
