# Intent Bridge Mobile App

**World-Class UX/UI for Human-Machine Co-Evolution**

A React Native + Expo application that provides real-time visibility into the Intent Bridge nerve system. Features glass-morphism design, animated components, and Claude Code-style agent visibility.

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Backend server running (see below)

### Running the App

**1. Start the Backend Server (Terminal 1):**
```bash
cd /path/to/Intent_Bridge
python -m uvicorn backend.server:app --host 0.0.0.0 --port 8090 --reload
```

**2. Start the Mobile App (Terminal 2):**
```bash
cd /path/to/Intent_Bridge/mobile
npm install
npx expo start --web
```

**3. Open in Browser:**
Navigate to `http://localhost:8081`

---

## Architecture

```
mobile/
├── App.tsx                 # Main app with navigation
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── AgentCard.tsx       # Agent status with animations
│   │   ├── AgentAvatar.tsx     # Animated agent avatars
│   │   ├── AlignmentRing.tsx   # Circular alignment visualization
│   │   ├── EventStream.tsx     # Real-time event feed
│   │   ├── FloatingGlassbox.tsx # Draggable overlay
│   │   ├── IntentCard.tsx      # Intent with uncertainty bars
│   │   ├── IntentGraph.tsx     # Graph visualization
│   │   └── Icons.tsx           # Custom SVG icons
│   ├── screens/            # App screens
│   │   ├── HomeScreen.tsx      # Main entry with glass-morphism
│   │   ├── SessionScreen.tsx   # Co-evolution session view
│   │   ├── GlassboxScreen.tsx  # Full transparency view
│   │   └── SettingsScreen.tsx  # Configuration
│   ├── services/           # Core services
│   │   ├── api.ts              # REST API client
│   │   ├── store.ts            # Zustand state management
│   │   └── haptics.ts          # Haptic feedback service
│   ├── hooks/              # React hooks
│   │   └── useWebSocket.ts     # WebSocket connection
│   └── theme.ts            # Design system tokens
└── package.json
```

---

## Key Components

### AgentCard
Displays an agent with real-time status, thinking process, and decisions.

**Features:**
- TypewriterText animation for thoughts
- Animated confidence bars
- Glow effect when active
- Compact row variant for lists

```tsx
<AgentCard
  id="clarifier-1"
  name="Clarifier"
  type="Clarifier"
  status={{ label: "Thinking", color: "#3498db", is_active: true }}
  thought_bubble={{ visible: true, text: "Analyzing intent..." }}
  decision_display={{ visible: true, text: "User wants REST API", confidence: 0.78 }}
/>
```

### IntentCard
Shows an intent with dual uncertainty visualization.

**Features:**
- Spring-physics uncertainty bars
- Clarity metrics (inverse of uncertainty)
- Evolution history indicator
- Verified badge

### EventStream
Real-time feed of all nerve system activity.

**Features:**
- Slide-in animations for new events
- Filter by event type
- Importance indicators (dot size/color)
- Compact and full modes

### FloatingGlassbox
Draggable mini-overlay that provides constant visibility.

**Features:**
- Pulses when agents are active
- Draggable positioning
- Expands to show full state
- Shows agent count badge

### AlignmentRing
Circular visualization of alignment score.

**Features:**
- Animated SVG ring
- Color-coded (green/amber/red)
- Trend indicator
- Percentage display

---

## Design System

### Colors
```typescript
colors = {
  primary: '#3498db',      // Main brand blue
  background: '#16213e',   // Deep navy
  backgroundCard: '#1a1a2e',
  success: '#27ae60',      // Aligned
  warning: '#f39c12',      // Drifting
  error: '#e74c3c',        // Misaligned
  accent: '#9b59b6',       // Purple accent
}
```

### Agent States
| State | Color | Animation |
|-------|-------|-----------|
| Idle | Gray | None |
| Thinking | Blue | Pulse |
| Deciding | Amber | Pulse |
| Executing | Purple | Spin |
| Completed | Green | None |
| Error | Red | Shake |

### Animation Timings
- **Instant**: 100ms (micro-interactions)
- **Fast**: 200ms (quick transitions)
- **Standard**: 300ms (normal transitions)
- **Emphasis**: 400ms (state changes)

---

## State Management

Uses Zustand for global state:

```typescript
interface AppState {
  connected: boolean;       // WebSocket connection status
  sessionId: string | null; // Current session
  session: Session | null;  // Session data
  glassbox: GlassboxState;  // Full transparency state
}
```

### WebSocket Events
- `update` - State change from backend
- `phase_change` - Session phase transition
- `event` - New event from nerve system

---

## Haptic Feedback

Integrated haptics for tactile feedback:

```typescript
haptics.light()     // Light tap
haptics.medium()    // Medium impact
haptics.selection() // Selection feedback
haptics.success()   // Success notification
haptics.error()     // Error notification
haptics.toggle()    // Toggle switch
```

---

## Backend API

### REST Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/session/create` | Create new session |
| POST | `/session/{id}/clarify` | Human clarification |
| POST | `/session/{id}/validate` | Validate inference |
| POST | `/session/{id}/complete` | Complete session |
| GET | `/glassbox` | Get full state |

### WebSocket
Connect to `ws://localhost:8090/ws/{session_id}` for real-time updates.

---

## Building for Production

### iOS
```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile production
eas submit --platform ios
```

### Android
```bash
eas build --platform android --profile production
```

### Web
```bash
npx expo export:web
```

---

## Troubleshooting

### "Cannot connect to server"
1. Ensure backend is running on port 8090
2. Check Settings screen for correct server URL
3. Verify network connectivity

### "No agents showing"
- Agents are created when a session starts
- Navigate to Session screen and start a co-evolution

### "Events not updating"
- Check WebSocket connection (indicator in footer)
- Verify backend is emitting events

---

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| expo | ~50.0.0 | React Native framework |
| expo-haptics | ~12.8.0 | Haptic feedback |
| expo-linear-gradient | ~12.7.0 | Gradient backgrounds |
| zustand | ^4.4.0 | State management |
| socket.io-client | ^4.6.0 | WebSocket client |
| react-native-svg | ~14.1.0 | SVG support |
| react-native-reanimated | ~3.6.0 | Advanced animations |

---

## License

MIT License - Part of the Intent Bridge project.
