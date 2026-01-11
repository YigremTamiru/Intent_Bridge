"""
LLM Client

Integration with free LLM APIs:
- Groq (free tier - fast inference)
- OpenRouter (free models available)

These provide the "mouth" - the language generation capability
that agents use to communicate and reason.
"""

from typing import Dict, List, Any, Optional, AsyncGenerator
from dataclasses import dataclass
from abc import ABC, abstractmethod
import aiohttp
import json
import os


@dataclass
class LLMResponse:
    """Response from LLM."""
    content: str
    model: str
    usage: Dict[str, int]
    finish_reason: str
    raw_response: Dict[str, Any]


@dataclass
class Message:
    """Chat message."""
    role: str  # "system", "user", "assistant"
    content: str


class LLMClient(ABC):
    """Base LLM client interface."""

    @abstractmethod
    async def complete(
        self,
        messages: List[Message],
        **kwargs
    ) -> LLMResponse:
        """Generate a completion."""
        pass

    @abstractmethod
    async def stream(
        self,
        messages: List[Message],
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Stream a completion."""
        pass


class GroqClient(LLMClient):
    """
    Groq API client.

    Groq offers free tier with:
    - llama-3.1-70b-versatile
    - llama-3.1-8b-instant
    - mixtral-8x7b-32768

    Fast inference - good for real-time agent responses.
    """

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("GROQ_API_KEY")
        self.base_url = "https://api.groq.com/openai/v1"
        self.default_model = "llama-3.1-8b-instant"  # Fast, free

    async def complete(
        self,
        messages: List[Message],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        **kwargs
    ) -> LLMResponse:
        """Generate a completion using Groq."""
        if not self.api_key:
            raise ValueError("GROQ_API_KEY not set")

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model or self.default_model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
            **kwargs
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=payload) as response:
                if response.status != 200:
                    error = await response.text()
                    raise Exception(f"Groq API error: {error}")

                data = await response.json()

        return LLMResponse(
            content=data["choices"][0]["message"]["content"],
            model=data["model"],
            usage=data.get("usage", {}),
            finish_reason=data["choices"][0]["finish_reason"],
            raw_response=data
        )

    async def stream(
        self,
        messages: List[Message],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Stream a completion from Groq."""
        if not self.api_key:
            raise ValueError("GROQ_API_KEY not set")

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model or self.default_model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True,
            **kwargs
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=payload) as response:
                async for line in response.content:
                    line = line.decode('utf-8').strip()
                    if line.startswith("data: "):
                        data = line[6:]
                        if data == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data)
                            content = chunk["choices"][0]["delta"].get("content", "")
                            if content:
                                yield content
                        except json.JSONDecodeError:
                            pass


class OpenRouterClient(LLMClient):
    """
    OpenRouter API client.

    OpenRouter provides access to many models, some free:
    - mistralai/mistral-7b-instruct (free)
    - google/gemma-7b-it (free)
    - Others with free tier limits
    """

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("OPENROUTER_API_KEY")
        self.base_url = "https://openrouter.ai/api/v1"
        self.default_model = "mistralai/mistral-7b-instruct:free"

    async def complete(
        self,
        messages: List[Message],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        **kwargs
    ) -> LLMResponse:
        """Generate a completion using OpenRouter."""
        if not self.api_key:
            raise ValueError("OPENROUTER_API_KEY not set")

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://intent-bridge.app",
            "X-Title": "Intent Bridge"
        }

        payload = {
            "model": model or self.default_model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "temperature": temperature,
            "max_tokens": max_tokens,
            **kwargs
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=payload) as response:
                if response.status != 200:
                    error = await response.text()
                    raise Exception(f"OpenRouter API error: {error}")

                data = await response.json()

        return LLMResponse(
            content=data["choices"][0]["message"]["content"],
            model=data["model"],
            usage=data.get("usage", {}),
            finish_reason=data["choices"][0]["finish_reason"],
            raw_response=data
        )

    async def stream(
        self,
        messages: List[Message],
        model: Optional[str] = None,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Stream a completion from OpenRouter."""
        # Similar implementation to Groq
        # OpenRouter supports streaming in the same format
        if not self.api_key:
            raise ValueError("OPENROUTER_API_KEY not set")

        url = f"{self.base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://intent-bridge.app",
            "X-Title": "Intent Bridge"
        }

        payload = {
            "model": model or self.default_model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "stream": True,
            **kwargs
        }

        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers, json=payload) as response:
                async for line in response.content:
                    line = line.decode('utf-8').strip()
                    if line.startswith("data: "):
                        data = line[6:]
                        if data == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data)
                            content = chunk["choices"][0]["delta"].get("content", "")
                            if content:
                                yield content
                        except json.JSONDecodeError:
                            pass


class AgentLLM:
    """
    LLM wrapper specifically for agent operations.
    Provides structured prompts for agent tasks.
    """

    def __init__(self, client: LLMClient):
        self.client = client
        self.system_prompt = """You are an AI agent within the Intent Bridge system.
Your role is to help maintain alignment between human intent and machine execution.

Key principles:
1. Always make your reasoning visible
2. Express uncertainty clearly
3. Ask for clarification when needed
4. Track alignment throughout your actions

Respond in a structured way that can be parsed for the glassbox UI."""

    async def think(self, context: str, question: str) -> str:
        """Agent thinking - visible reasoning."""
        messages = [
            Message("system", self.system_prompt),
            Message("user", f"Context:\n{context}\n\nThink through this: {question}")
        ]
        response = await self.client.complete(messages, temperature=0.7)
        return response.content

    async def decide(self, options: List[str], context: str) -> Dict[str, Any]:
        """Agent decision making."""
        options_text = "\n".join(f"{i+1}. {opt}" for i, opt in enumerate(options))
        messages = [
            Message("system", self.system_prompt),
            Message("user", f"""Context: {context}

Options:
{options_text}

Analyze each option and decide. Respond in JSON format:
{{"decision": <option number>, "rationale": "<your reasoning>", "confidence": <0.0-1.0>}}""")
        ]
        response = await self.client.complete(messages, temperature=0.3)

        try:
            return json.loads(response.content)
        except json.JSONDecodeError:
            return {
                "decision": 1,
                "rationale": response.content,
                "confidence": 0.5
            }

    async def infer(self, observation: str, context: str) -> Dict[str, Any]:
        """Agent inference from observations."""
        messages = [
            Message("system", self.system_prompt),
            Message("user", f"""Context: {context}

Observation: {observation}

What can you infer from this? Respond in JSON format:
{{"inference": "<your inference>", "confidence": <0.0-1.0>, "needs_validation": <true/false>}}""")
        ]
        response = await self.client.complete(messages, temperature=0.5)

        try:
            return json.loads(response.content)
        except json.JSONDecodeError:
            return {
                "inference": response.content,
                "confidence": 0.5,
                "needs_validation": True
            }

    async def clarify(self, intent: str, ambiguity: str) -> str:
        """Generate clarifying question."""
        messages = [
            Message("system", self.system_prompt),
            Message("user", f"""Intent: {intent}

This aspect is ambiguous: {ambiguity}

Generate a clarifying question to reduce this ambiguity. Be specific and helpful.""")
        ]
        response = await self.client.complete(messages, temperature=0.6)
        return response.content


def create_llm_client(provider: str = "groq") -> LLMClient:
    """Factory function to create LLM client."""
    if provider == "groq":
        return GroqClient()
    elif provider == "openrouter":
        return OpenRouterClient()
    else:
        raise ValueError(f"Unknown provider: {provider}")


def create_agent_llm(provider: str = "groq") -> AgentLLM:
    """Create an agent-specific LLM wrapper."""
    client = create_llm_client(provider)
    return AgentLLM(client)
