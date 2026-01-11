"""
Intent Bridge Backend

FastAPI server providing:
- REST API for session management
- WebSocket for real-time glassbox updates
- LLM integration (Groq free tier)
"""

from .server import create_app, run_server
from .llm import LLMClient, create_llm_client

__all__ = [
    'create_app',
    'run_server',
    'LLMClient',
    'create_llm_client'
]
