/**
 * Global State Store
 *
 * Using Zustand for simple, fast state management.
 * Stores the glassbox state received from the server.
 */

import { create } from 'zustand';

// Types matching the backend glassbox state

interface AgentView {
  id: string;
  name: string;
  type: string;
  status: {
    label: string;
    color: string;
    is_active: boolean;
  };
  thought_bubble: {
    visible: boolean;
    text: string;
  };
  decision_display: {
    visible: boolean;
    text: string;
    confidence: number;
    confidence_bar: {
      width: string;
      color: string;
    };
  };
  alignment_indicator: {
    score: number;
    level: string;
    color: string;
  };
}

interface IntentView {
  id: string;
  content: string;
  type_badge: {
    text: string;
    color: string;
  };
  source_badge: {
    text: string;
    is_human: boolean;
  };
  status_badge: {
    text: string;
    color: string;
  };
  uncertainty_bars: {
    human: { width: string; label: string };
    machine: { width: string; label: string };
  };
}

interface EventView {
  id: string;
  type: string;
  source: string;
  message: string;
  timestamp: string;
  style: {
    importance: string;
    icon: string;
    color: string;
  };
}

interface AlignmentIndicator {
  score: number;
  percentage: string;
  trend: string;
  color: string;
  label: string;
}

interface ActionButton {
  id: string;
  type: string;
  label: string;
  sublabel?: string;
  action: string;
  disabled?: boolean;
  priority?: string;
  style: {
    color: string;
    icon: string;
  };
}

interface GlassboxState {
  header: {
    title: string;
    phase: string;
    phase_label: string;
    alignment_badge: {
      value: string;
      color: string;
      trend: string;
      trend_icon: string;
    };
  };
  agents: AgentView[];
  intents: IntentView[];
  events: EventView[];
  alignment: AlignmentIndicator;
  actions: ActionButton[];
  meta: {
    connected: boolean;
    last_update: string;
    total_events: number;
  };
}

interface StoreState {
  // Connection
  connected: boolean;
  serverUrl: string;

  // Session
  sessionId: string | null;
  sessionPhase: string;

  // Glassbox state
  glassbox: GlassboxState | null;

  // Pending input
  pendingValidations: any[];
  awaitingInput: boolean;

  // Actions
  setConnected: (connected: boolean) => void;
  setServerUrl: (url: string) => void;
  setSessionId: (id: string | null) => void;
  setGlassboxState: (state: GlassboxState) => void;
  addEvent: (event: EventView) => void;
  updateAgent: (agent: AgentView) => void;
  setPendingValidations: (validations: any[]) => void;
  resolveValidation: (id: string) => void;
  reset: () => void;
}

const initialGlassbox: GlassboxState = {
  header: {
    title: 'Intent Bridge',
    phase: 'idle',
    phase_label: 'Ready',
    alignment_badge: {
      value: '100%',
      color: '#27ae60',
      trend: 'stable',
      trend_icon: 'minus',
    },
  },
  agents: [],
  intents: [],
  events: [],
  alignment: {
    score: 1.0,
    percentage: '100%',
    trend: 'stable',
    color: '#27ae60',
    label: 'Aligned',
  },
  actions: [],
  meta: {
    connected: false,
    last_update: '',
    total_events: 0,
  },
};

export const useStore = create<StoreState>((set, get) => ({
  // Initial state
  connected: false,
  serverUrl: 'http://localhost:8000',
  sessionId: null,
  sessionPhase: 'idle',
  glassbox: initialGlassbox,
  pendingValidations: [],
  awaitingInput: false,

  // Actions
  setConnected: (connected) => set({ connected }),

  setServerUrl: (url) => set({ serverUrl: url }),

  setSessionId: (id) => set({ sessionId: id }),

  setGlassboxState: (state) =>
    set({
      glassbox: state,
      sessionPhase: state.header?.phase || 'idle',
      awaitingInput: state.actions?.some((a) => a.priority === 'high'),
    }),

  addEvent: (event) =>
    set((state) => ({
      glassbox: state.glassbox
        ? {
            ...state.glassbox,
            events: [...state.glassbox.events.slice(-49), event],
          }
        : null,
    })),

  updateAgent: (agent) =>
    set((state) => {
      if (!state.glassbox) return state;

      const agents = state.glassbox.agents.map((a) =>
        a.id === agent.id ? agent : a
      );

      // Add if not exists
      if (!agents.find((a) => a.id === agent.id)) {
        agents.push(agent);
      }

      return {
        glassbox: {
          ...state.glassbox,
          agents,
        },
      };
    }),

  setPendingValidations: (validations) =>
    set({
      pendingValidations: validations,
      awaitingInput: validations.length > 0,
    }),

  resolveValidation: (id) =>
    set((state) => ({
      pendingValidations: state.pendingValidations.filter((v) => v.id !== id),
      awaitingInput: state.pendingValidations.length > 1,
    })),

  reset: () =>
    set({
      sessionId: null,
      sessionPhase: 'idle',
      glassbox: initialGlassbox,
      pendingValidations: [],
      awaitingInput: false,
    }),
}));
