"""
Glassbox Renderer

Transforms glassbox state into formats for different UI targets.
The mobile app will receive JSON that maps directly to React Native components.
"""

from typing import Dict, List, Any, Optional
from .state import GlassboxState, AgentView, IntentView, AgentStatus, AlignmentLevel


class GlassboxRenderer:
    """
    Renders glassbox state for UI consumption.
    """

    def __init__(self):
        # Color mappings for status indicators
        self.status_colors = {
            AgentStatus.IDLE: "#888888",
            AgentStatus.THINKING: "#3498db",
            AgentStatus.DECIDING: "#f39c12",
            AgentStatus.EXECUTING: "#9b59b6",
            AgentStatus.WAITING: "#95a5a6",
            AgentStatus.ERROR: "#e74c3c",
            AgentStatus.COMPLETED: "#27ae60"
        }

        self.alignment_colors = {
            AlignmentLevel.ALIGNED: "#27ae60",
            AlignmentLevel.DRIFTING: "#f39c12",
            AlignmentLevel.MISALIGNED: "#e74c3c",
            AlignmentLevel.UNKNOWN: "#95a5a6"
        }

    def render_for_mobile(self, state: GlassboxState) -> Dict[str, Any]:
        """
        Render state for React Native mobile app.
        Returns a structure that maps to mobile components.
        """
        return {
            "header": self._render_header(state),
            "agents": self._render_agents_grid(state),
            "intents": self._render_intents_list(state),
            "events": self._render_events_feed(state),
            "alignment": self._render_alignment_indicator(state),
            "actions": self._render_action_buttons(state),
            "meta": {
                "connected": state.connected,
                "last_update": state.last_update,
                "total_events": state.total_events
            }
        }

    def _render_header(self, state: GlassboxState) -> Dict[str, Any]:
        """Render header component data."""
        return {
            "title": state.session_name or "Intent Bridge",
            "phase": state.session_phase,
            "phase_label": self._phase_to_label(state.session_phase),
            "alignment_badge": {
                "value": f"{state.overall_alignment:.0%}",
                "color": self._alignment_to_color(state.overall_alignment),
                "trend": state.alignment_trend,
                "trend_icon": self._trend_to_icon(state.alignment_trend)
            }
        }

    def _render_agents_grid(self, state: GlassboxState) -> List[Dict[str, Any]]:
        """Render agent cards for grid display."""
        cards = []

        for agent_id, agent in state.agents.items():
            card = {
                "id": agent.id,
                "name": agent.name,
                "type_label": agent.type.capitalize(),
                "status": {
                    "label": agent.status.value.capitalize(),
                    "color": self.status_colors.get(agent.status, "#888888"),
                    "is_active": agent.status in [AgentStatus.THINKING, AgentStatus.EXECUTING]
                },
                "thought_bubble": {
                    "visible": bool(agent.current_thought),
                    "text": agent.current_thought[:100] + "..." if len(agent.current_thought) > 100 else agent.current_thought
                },
                "decision_display": {
                    "visible": bool(agent.last_decision),
                    "text": agent.last_decision[:80],
                    "confidence": agent.decision_confidence,
                    "confidence_bar": {
                        "width": f"{agent.decision_confidence * 100}%",
                        "color": self._confidence_to_color(agent.decision_confidence)
                    }
                },
                "alignment_indicator": {
                    "score": agent.alignment_score,
                    "level": agent.alignment_level.value,
                    "color": self.alignment_colors.get(agent.alignment_level, "#888888")
                },
                "activity_indicator": {
                    "messages": agent.messages_sent + agent.messages_received,
                    "events": agent.events_processed
                }
            }
            cards.append(card)

        return cards

    def _render_intents_list(self, state: GlassboxState) -> List[Dict[str, Any]]:
        """Render intent items for list display."""
        items = []

        for intent_id, intent in state.intents.items():
            item = {
                "id": intent.id,
                "content": intent.content,
                "type_badge": {
                    "text": intent.type.upper(),
                    "color": self._intent_type_color(intent.type)
                },
                "source_badge": {
                    "text": intent.source,
                    "is_human": intent.source == "human"
                },
                "status_badge": {
                    "text": intent.status,
                    "color": self._intent_status_color(intent.status)
                },
                "uncertainty_bars": {
                    "human": {
                        "width": f"{intent.human_uncertainty * 100}%",
                        "label": f"Human: {intent.human_uncertainty:.0%}"
                    },
                    "machine": {
                        "width": f"{intent.machine_uncertainty * 100}%",
                        "label": f"Machine: {intent.machine_uncertainty:.0%}"
                    }
                },
                "transformations": {
                    "count": intent.transformation_count,
                    "has_history": bool(intent.transformation_history)
                },
                "verified_badge": {
                    "visible": intent.verified,
                    "score": f"{intent.alignment_score:.0%}"
                }
            }
            items.append(item)

        return items

    def _render_events_feed(self, state: GlassboxState) -> List[Dict[str, Any]]:
        """Render events for feed display."""
        feed_items = []

        for event in reversed(state.events[-20:]):  # Most recent first
            item = {
                "id": event.id,
                "type": event.type,
                "source": event.source,
                "message": event.message,
                "timestamp": event.timestamp,
                "time_ago": self._time_ago(event.timestamp),
                "style": {
                    "importance": event.importance,
                    "icon": event.icon,
                    "color": self._importance_to_color(event.importance)
                }
            }
            feed_items.append(item)

        return feed_items

    def _render_alignment_indicator(self, state: GlassboxState) -> Dict[str, Any]:
        """Render the main alignment indicator."""
        return {
            "score": state.overall_alignment,
            "percentage": f"{state.overall_alignment:.0%}",
            "trend": state.alignment_trend,
            "color": self._alignment_to_color(state.overall_alignment),
            "ring": {
                "progress": state.overall_alignment * 360,  # Degrees for circular indicator
                "stroke_color": self._alignment_to_color(state.overall_alignment),
                "background_color": "#2a2a2a"
            },
            "label": self._alignment_to_label(state.overall_alignment)
        }

    def _render_action_buttons(self, state: GlassboxState) -> List[Dict[str, Any]]:
        """Render action buttons based on current state."""
        buttons = []

        if state.awaiting_human_input:
            for validation in state.pending_validations[:3]:
                buttons.append({
                    "id": f"validate_{validation.get('id', '')}",
                    "type": "validation",
                    "label": "Validate",
                    "sublabel": validation.get('item', '')[:30],
                    "action": "validate",
                    "data": validation,
                    "priority": "high",
                    "style": {
                        "color": "#3498db",
                        "icon": "check-circle"
                    }
                })

        # Standard actions
        buttons.append({
            "id": "clarify",
            "type": "action",
            "label": "Clarify",
            "action": "open_clarify",
            "disabled": not state.session_id,
            "style": {"color": "#9b59b6", "icon": "edit"}
        })

        buttons.append({
            "id": "synthesize",
            "type": "action",
            "label": "Synthesize",
            "action": "synthesize",
            "disabled": state.session_phase not in ["refinement", "implementation"],
            "style": {"color": "#27ae60", "icon": "layers"}
        })

        return buttons

    # Helper methods

    def _phase_to_label(self, phase: str) -> str:
        labels = {
            "idle": "Ready",
            "initialization": "Initializing",
            "exploration": "Exploring",
            "refinement": "Refining",
            "implementation": "Implementing",
            "verification": "Verifying",
            "integration": "Integrating"
        }
        return labels.get(phase, phase.capitalize())

    def _alignment_to_color(self, score: float) -> str:
        if score >= 0.8:
            return "#27ae60"  # Green
        elif score >= 0.5:
            return "#f39c12"  # Yellow
        else:
            return "#e74c3c"  # Red

    def _alignment_to_label(self, score: float) -> str:
        if score >= 0.9:
            return "Strongly Aligned"
        elif score >= 0.7:
            return "Aligned"
        elif score >= 0.5:
            return "Drifting"
        elif score >= 0.3:
            return "Misaligned"
        else:
            return "Critical"

    def _trend_to_icon(self, trend: str) -> str:
        icons = {
            "improving": "trending-up",
            "stable": "minus",
            "declining": "trending-down"
        }
        return icons.get(trend, "minus")

    def _confidence_to_color(self, confidence: float) -> str:
        if confidence >= 0.8:
            return "#27ae60"
        elif confidence >= 0.5:
            return "#f39c12"
        else:
            return "#e74c3c"

    def _intent_type_color(self, intent_type: str) -> str:
        colors = {
            "goal": "#3498db",
            "constraint": "#e74c3c",
            "context": "#95a5a6",
            "value": "#9b59b6"
        }
        return colors.get(intent_type, "#888888")

    def _intent_status_color(self, status: str) -> str:
        colors = {
            "active": "#3498db",
            "evolved": "#f39c12",
            "verified": "#27ae60",
            "implemented": "#27ae60"
        }
        return colors.get(status, "#888888")

    def _importance_to_color(self, importance: str) -> str:
        colors = {
            "low": "#95a5a6",
            "normal": "#3498db",
            "high": "#f39c12",
            "critical": "#e74c3c"
        }
        return colors.get(importance, "#3498db")

    def _time_ago(self, timestamp: str) -> str:
        """Calculate relative time string from timestamp."""
        from datetime import datetime
        try:
            # Parse ISO timestamp
            event_time = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
            now = datetime.now(event_time.tzinfo) if event_time.tzinfo else datetime.now()

            diff = now - event_time
            seconds = diff.total_seconds()

            if seconds < 5:
                return "just now"
            elif seconds < 60:
                return f"{int(seconds)}s ago"
            elif seconds < 3600:
                minutes = int(seconds / 60)
                return f"{minutes}m ago"
            elif seconds < 86400:
                hours = int(seconds / 3600)
                return f"{hours}h ago"
            else:
                days = int(seconds / 86400)
                return f"{days}d ago"
        except Exception:
            return "just now"


def create_renderer() -> GlassboxRenderer:
    """Factory function for renderer."""
    return GlassboxRenderer()
