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
        # Update state manager based on event type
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

        # Add event to state's event list for UI display
        from glassbox.state import EventView
        event_view = EventView(
            id=event.id,
            type=event.type.value,
            source=event.source_id,
            message=_format_event_message(event),
            timestamp=event.timestamp,
            importance=event.importance,
            icon=_event_type_to_icon(event.type.value)
        )
        state_manager.state.add_event(event_view)

        # Schedule broadcast (async in sync callback)
        asyncio.create_task(broadcast_update(event))

    def _format_event_message(event: Event) -> str:
        """Format event payload into readable message."""
        payload = event.payload
        event_type = event.type.value

        if event_type == "agent.thinking":
            return payload.get("thought", "Thinking...")
        elif event_type == "agent.decided":
            return payload.get("decision", "Made a decision")
        elif event_type == "agent.executed":
            return payload.get("result", "Action executed")
        elif event_type == "agent.started":
            return f"{payload.get('name', 'Agent')} started"
        elif event_type == "agent.completed":
            return f"Agent completed: {payload.get('message', '')}"
        elif event_type == "intent.created":
            intent = payload.get("intent", payload.get("content", ""))
            return f"Intent: {intent[:50]}..." if len(intent) > 50 else f"Intent: {intent}"
        elif event_type == "intent.clarified":
            return f"Clarified: {payload.get('message', '')[:40]}..."
        elif event_type == "intent.transformed":
            return f"Intent transformed: {payload.get('transformation', 'evolution')}"
        elif event_type == "alignment.check":
            score = payload.get("score", 0)
            return f"Alignment: {score:.0%} - {payload.get('message', '')}"
        elif event_type == "alignment.verified":
            return f"Alignment verified: {payload.get('message', '')}"
        elif event_type == "comm.human_to_agent":
            return f"Human: {payload.get('message', payload.get('action', ''))[:40]}..."
        else:
            return payload.get("message", event_type)

    def _event_type_to_icon(event_type: str) -> str:
        """Map event type to icon name."""
        icons = {
            "agent.thinking": "brain",
            "agent.decided": "check",
            "agent.executed": "zap",
            "agent.started": "play",
            "agent.completed": "check-circle",
            "agent.error": "alert-circle",
            "intent.created": "target",
            "intent.clarified": "edit",
            "intent.transformed": "git-branch",
            "intent.verified": "shield",
            "alignment.check": "activity",
            "alignment.verified": "check-circle",
            "alignment.drift": "alert-triangle",
            "comm.human_to_agent": "user",
            "comm.agent_to_human": "cpu"
        }
        return icons.get(event_type, "info")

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
        session_id = result["session_id"]

        # Update state manager with session info
        state_manager.state.session_id = session_id
        state_manager.state.session_name = request.name or "Co-Evolution Session"
        state_manager.state.session_phase = "clarification"

        # Create and register agents
        agents_to_create = [
            {"id": "clarifier-1", "name": "Clarifier", "type": "clarifier"},
            {"id": "implementer-1", "name": "Implementer", "type": "implementer"},
            {"id": "verifier-1", "name": "Verifier", "type": "verifier"},
        ]

        for agent_info in agents_to_create:
            # Emit AGENT_STARTED event - this will register the agent in state
            app.state.event_bus.emit(
                EventType.AGENT_STARTED,
                source_id=agent_info["id"],
                source_type="agent",
                payload={
                    "name": agent_info["name"],
                    "type": agent_info["type"],
                    "session_id": session_id
                }
            )

        # Emit intent created event
        app.state.event_bus.emit(
            EventType.INTENT_CREATED,
            source_id="human",
            source_type="human",
            payload={
                "session_id": session_id,
                "intent": request.intent,
                "intent_id": f"intent-{session_id[:8]}",
                "content": request.intent,
                "type": "goal",
                "source": "human",
                "human_uncertainty": 0.3,
                "machine_uncertainty": 0.5
            }
        )

        # Clarifier starts thinking about the intent
        app.state.event_bus.emit(
            EventType.AGENT_THINKING,
            source_id="clarifier-1",
            source_type="agent",
            payload={
                "thought": f"Analyzing intent: '{request.intent[:50]}...'",
                "progress": 0.2
            }
        )

        # Simulate initial clarifier analysis
        await asyncio.sleep(0.3)  # Brief delay for realistic feel

        app.state.event_bus.emit(
            EventType.AGENT_THINKING,
            source_id="clarifier-1",
            source_type="agent",
            payload={
                "thought": "Identifying implicit constraints and assumptions...",
                "progress": 0.5
            }
        )

        await asyncio.sleep(0.2)

        # Clarifier makes initial decision
        app.state.event_bus.emit(
            EventType.AGENT_DECIDED,
            source_id="clarifier-1",
            source_type="agent",
            payload={
                "decision": "Identified key aspects requiring clarification",
                "confidence": 0.7
            }
        )

        # Check alignment
        app.state.event_bus.emit(
            EventType.ALIGNMENT_CHECK,
            source_id="system",
            source_type="system",
            payload={
                "score": 0.85,
                "status": "aligned",
                "message": "Initial alignment established"
            }
        )

        return result

    @app.post("/session/clarify")
    async def clarify(request: ClarifyRequest):
        """Human provides clarification."""
        try:
            # Emit human input event
            app.state.event_bus.emit(
                EventType.HUMAN_TO_AGENT,
                source_id="human",
                source_type="human",
                payload={
                    "message": request.message,
                    "target_node_id": request.target_node_id
                }
            )

            # Clarifier starts processing
            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="clarifier-1",
                source_type="agent",
                payload={
                    "thought": f"Processing clarification: '{request.message[:40]}...'",
                    "progress": 0.3
                }
            )

            result = app.state.bridge.human_says(
                request.message,
                target_node_id=request.target_node_id
            )

            # Clarifier analyzes the clarification
            await asyncio.sleep(0.2)
            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="clarifier-1",
                source_type="agent",
                payload={
                    "thought": "Integrating new information into intent model...",
                    "progress": 0.7
                }
            )

            await asyncio.sleep(0.2)

            # Clarifier makes decision based on new clarity
            clarity = result.get("clarity", 0)
            app.state.event_bus.emit(
                EventType.AGENT_DECIDED,
                source_id="clarifier-1",
                source_type="agent",
                payload={
                    "decision": f"Intent clarity improved to {int(clarity * 100)}%",
                    "confidence": clarity
                }
            )

            # Emit intent clarified event
            app.state.event_bus.emit(
                EventType.INTENT_CLARIFIED,
                source_id="human",
                source_type="human",
                payload={
                    "message": request.message,
                    "clarity": clarity
                }
            )

            # Update alignment based on new clarity
            new_alignment = min(0.95, 0.7 + clarity * 0.3)
            app.state.event_bus.emit(
                EventType.ALIGNMENT_CHECK,
                source_id="system",
                source_type="system",
                payload={
                    "score": new_alignment,
                    "status": "aligned" if new_alignment > 0.8 else "drifting",
                    "message": f"Alignment updated after clarification"
                }
            )

            return result
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/validate")
    async def validate(request: ValidateRequest):
        """Validate a machine inference."""
        try:
            # Human provides validation
            app.state.event_bus.emit(
                EventType.HUMAN_TO_AGENT,
                source_id="human",
                source_type="human",
                payload={
                    "action": "validation",
                    "node_id": request.node_id,
                    "is_valid": request.is_valid,
                    "correction": request.correction
                }
            )

            # Verifier processes validation
            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "thought": f"Processing validation for inference: {'Approved' if request.is_valid else 'Rejected'}",
                    "progress": 0.5
                }
            )

            result = app.state.bridge.validate(
                request.node_id,
                request.is_valid,
                request.correction
            )

            await asyncio.sleep(0.2)

            # Verifier makes decision
            app.state.event_bus.emit(
                EventType.AGENT_DECIDED,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "decision": f"Validation {'accepted' if request.is_valid else 'rejected with correction'}",
                    "confidence": 0.9 if request.is_valid else 0.7
                }
            )

            # Update alignment
            alignment_delta = 0.05 if request.is_valid else -0.02
            current_alignment = state_manager.state.overall_alignment
            new_alignment = max(0.5, min(1.0, current_alignment + alignment_delta))

            app.state.event_bus.emit(
                EventType.ALIGNMENT_CHECK,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "score": new_alignment,
                    "status": "aligned" if new_alignment > 0.8 else "drifting",
                    "message": f"Alignment {'improved' if alignment_delta > 0 else 'adjusted'} after validation",
                    "agent_id": "verifier-1"
                }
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
            # Implementer starts synthesis
            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "thought": "Beginning synthesis of validated intents...",
                    "progress": 0.2
                }
            )

            await asyncio.sleep(0.3)

            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "thought": "Merging constraints and context into coherent goal...",
                    "progress": 0.5
                }
            )

            result = app.state.bridge.synthesize()

            await asyncio.sleep(0.3)

            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "thought": "Finalizing synthesized intent structure...",
                    "progress": 0.8
                }
            )

            await asyncio.sleep(0.2)

            # Implementer completes synthesis
            app.state.event_bus.emit(
                EventType.AGENT_DECIDED,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "decision": "Intent synthesis complete - ready for verification",
                    "confidence": result.get("clarity", 0.8)
                }
            )

            app.state.event_bus.emit(
                EventType.AGENT_EXECUTED,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "action": "synthesize",
                    "result": "Intent graph synthesized successfully",
                    "success": True
                }
            )

            # Update phase
            state_manager.state.session_phase = "refinement"

            # Emit intent transformed event
            app.state.event_bus.emit(
                EventType.INTENT_TRANSFORMED,
                source_id="implementer-1",
                source_type="agent",
                payload={
                    "intent_id": state_manager.state.session_id,
                    "transformation": "synthesis",
                    "new_form": "Synthesized intent graph"
                }
            )

            return result
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/verify")
    async def verify(request: VerifyRequest):
        """Verify alignment with output."""
        try:
            # Verifier starts verification
            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "thought": "Comparing output against synthesized intent...",
                    "progress": 0.3
                }
            )

            await asyncio.sleep(0.3)

            app.state.event_bus.emit(
                EventType.AGENT_THINKING,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "thought": "Checking structural alignment and constraint satisfaction...",
                    "progress": 0.6
                }
            )

            result = app.state.bridge.verify(request.output_description)

            await asyncio.sleep(0.2)

            verification = result.get("verification", {})
            is_aligned = verification.get("status") == "verified"

            # Verifier makes decision
            app.state.event_bus.emit(
                EventType.AGENT_DECIDED,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "decision": f"Verification {'passed' if is_aligned else 'identified issues'}",
                    "confidence": verification.get("alignment_score", 0.8)
                }
            )

            # Emit verification result
            app.state.event_bus.emit(
                EventType.ALIGNMENT_VERIFIED if is_aligned else EventType.ALIGNMENT_DRIFT,
                source_id="verifier-1",
                source_type="agent",
                payload={
                    "score": verification.get("alignment_score", 0.8),
                    "status": "verified" if is_aligned else "drifting",
                    "summary": verification.get("summary", ""),
                    "agent_id": "verifier-1"
                }
            )

            # Update phase if verified
            if is_aligned:
                state_manager.state.session_phase = "verification"

            return result
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

    @app.post("/session/complete")
    async def complete_session():
        """Complete the current session."""
        try:
            # All agents complete their work
            for agent_id in ["clarifier-1", "implementer-1", "verifier-1"]:
                app.state.event_bus.emit(
                    EventType.AGENT_COMPLETED,
                    source_id=agent_id,
                    source_type="agent",
                    payload={
                        "status": "completed",
                        "message": "Session complete"
                    }
                )

            result = app.state.bridge.complete()

            # Update phase
            state_manager.state.session_phase = "completion"

            # Emit final alignment verified
            app.state.event_bus.emit(
                EventType.ALIGNMENT_VERIFIED,
                source_id="system",
                source_type="system",
                payload={
                    "score": 1.0,
                    "status": "verified",
                    "message": "Co-evolution session completed successfully"
                }
            )

            return result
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


def run_server(host: str = "0.0.0.0", port: int = 8090):
    """Run the server."""
    app = create_app()
    uvicorn.run(app, host=host, port=port)


# Create app instance for uvicorn
app = create_app()

if __name__ == "__main__":
    run_server()
