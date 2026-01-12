"""
FastAPI Backend Server

The server that connects all components:
- REST API for client interactions
- WebSocket for real-time glassbox updates
- Event bus integration
- LLM API integration
"""

from typing import Dict, List, Any, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import json
import uvicorn

# Import our components
import sys
sys.path.insert(0, '..')

from bridge.interface import IntentBridge
from eventbus.bus import EventBus, Event, EventType, get_event_bus, set_event_bus
from eventbus.channels import AgentChannel, HumanChannel
from eventbus.subscribers import GlassboxSubscriber
from glassbox.state import GlassboxStateManager
from glassbox.renderer import GlassboxRenderer


# Request/Response models

class CreateSessionRequest(BaseModel):
    intent: str
    name: Optional[str] = None


class ClarifyRequest(BaseModel):
    message: str
    target_node_id: Optional[str] = None


class ValidateRequest(BaseModel):
    node_id: str
    is_valid: bool
    correction: Optional[str] = None


class VerifyRequest(BaseModel):
    output_description: str


# WebSocket connection manager

class ConnectionManager:
    """Manages WebSocket connections for real-time updates."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: Dict[str, Any]):
        """Broadcast message to all connected clients."""
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

    async def send_to(self, websocket: WebSocket, message: Dict[str, Any]):
        """Send message to specific client."""
        await websocket.send_json(message)


# Create app

def create_app() -> FastAPI:
    """Create and configure the FastAPI app."""

    app = FastAPI(
        title="Intent Bridge API",
        description="API for the Intent Bridge - human-machine co-evolution of intent",
        version="0.1.0"
    )

    # CORS for mobile app
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # Configure appropriately for production
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Initialize components
    event_bus = EventBus("main")
    set_event_bus(event_bus)

    bridge = IntentBridge("api")
    connection_manager = ConnectionManager()
    state_manager = GlassboxStateManager()
    renderer = GlassboxRenderer()

    # Set up glassbox subscriber
    glassbox = GlassboxSubscriber(event_bus)
    glassbox.activate()

    # Set up channels
    agent_channel = AgentChannel("agents", event_bus)
    human_channel = HumanChannel("human", event_bus)

    # Store in app state
    app.state.bridge = bridge
    app.state.event_bus = event_bus
    app.state.connection_manager = connection_manager
    app.state.state_manager = state_manager
    app.state.renderer = renderer
    app.state.glassbox = glassbox
    app.state.agent_channel = agent_channel
    app.state.human_channel = human_channel

    # Event handler to broadcast updates
    def on_event(event: Event):
        # Update state manager
        if event.type.value.startswith("agent."):
            state_manager.handle_agent_event(
                event.type.value,
                event.source_id,
                event.payload
            )
        elif event.type.value.startswith("intent."):
            state_manager.handle_intent_event(
                event.type.value,
                event.payload.get("intent_id", ""),
                event.payload
            )
        elif event.type.value.startswith("alignment."):
            state_manager.handle_alignment_event(
                event.type.value,
                event.payload
            )

        # Schedule broadcast (async in sync callback)
        asyncio.create_task(broadcast_update(event))

    async def broadcast_update(event: Event):
        state = state_manager.get_state_snapshot()
        rendered = renderer.render_for_mobile(state_manager.state)
        await connection_manager.broadcast({
            "type": "update",
            "event": event.to_dict(),
            "state": rendered
        })

    event_bus.subscribe_all(on_event)

    # Routes

    @app.get("/")
    async def root():
        return {
            "service": "Intent Bridge API",
            "version": "0.1.0",
            "status": "running"
        }

    @app.get("/health")
    async def health():
        return {"status": "healthy"}

    @app.get("/status")
    async def status():
        return app.state.bridge.status()

    # Session management

    @app.post("/session")
    async def create_session(request: CreateSessionRequest):
        """Create a new co-evolution session."""
        result = app.state.bridge.new_session(request.intent, request.name)

        # Emit event
        app.state.event_bus.emit(
            EventType.INTENT_CREATED,
            source_id="api",
            source_type="system",
            payload={
                "session_id": result["session_id"],
                "intent": request.intent
            }
        )

        return result

    @app.post("/session/clarify")
    async def clarify(request: ClarifyRequest):
        """Human provides clarification."""
        try:
            result = app.state.bridge.human_says(
                request.message,
                target_node_id=request.target_node_id
            )

            # Emit event
            app.state.event_bus.emit(
                EventType.INTENT_CLARIFIED,
                source_id="human",
                source_type="human",
                payload={
                    "message": request.message,
                    "clarity": result.get("clarity", 0)
                }
            )

            return result
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/validate")
    async def validate(request: ValidateRequest):
        """Validate a machine inference."""
        try:
            result = app.state.bridge.validate(
                request.node_id,
                request.is_valid,
                request.correction
            )
            return result
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.get("/session/pending")
    async def get_pending_validations():
        """Get pending validations."""
        try:
            return {"pending": app.state.bridge.get_pending_validations()}
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/synthesize")
    async def synthesize():
        """Synthesize current understanding."""
        try:
            return app.state.bridge.synthesize()
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/verify")
    async def verify(request: VerifyRequest):
        """Verify alignment with output."""
        try:
            return app.state.bridge.verify(request.output_description)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/complete")
    async def complete_session():
        """Complete the current session."""
        try:
            return app.state.bridge.complete()
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.get("/session/intent")
    async def get_intent_visualization():
        """Get current intent visualization."""
        try:
            return {"visualization": app.state.bridge.visualize_intent()}
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    # Glassbox endpoints

    @app.get("/glassbox/state")
    async def get_glassbox_state():
        """Get current glassbox state."""
        state = app.state.state_manager.get_state_snapshot()
        rendered = app.state.renderer.render_for_mobile(app.state.state_manager.state)
        return rendered

    @app.get("/glassbox/events")
    async def get_glassbox_events(limit: int = 50):
        """Get recent events."""
        return {"events": app.state.glassbox.get_state()["recent_events"][-limit:]}

    # WebSocket endpoint

    @app.websocket("/ws")
    async def websocket_endpoint(websocket: WebSocket):
        """WebSocket for real-time glassbox updates."""
        await app.state.connection_manager.connect(websocket)

        # Send initial state
        state = app.state.state_manager.get_state_snapshot()
        rendered = app.state.renderer.render_for_mobile(app.state.state_manager.state)
        await app.state.connection_manager.send_to(websocket, {
            "type": "initial_state",
            "state": rendered
        })

        try:
            while True:
                # Receive messages from client
                data = await websocket.receive_text()
                message = json.loads(data)

                # Handle client messages
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                elif message.get("type") == "human_input":
                    # Process human input through human channel
                    app.state.human_channel.receive_human_input(
                        "user",
                        message.get("input", ""),
                        message.get("input_type", "text")
                    )

        except WebSocketDisconnect:
            app.state.connection_manager.disconnect(websocket)

    return app


def run_server(host: str = "0.0.0.0", port: int = 8000):
    """Run the server."""
    app = create_app()
    uvicorn.run(app, host=host, port=port)


# Create app instance for uvicorn
app = create_app()

if __name__ == "__main__":
    run_server()
