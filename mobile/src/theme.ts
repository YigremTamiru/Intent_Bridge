/**
 * Intent Bridge - Visual Identity
 *
 * The brand system for the Intent Bridge.
 * Colors, typography, spacing, and iconography.
 */

// Brand Colors
export const colors = {
  // Primary
  primary: '#3498db',
  primaryLight: '#5dade2',
  primaryDark: '#2980b9',

  // Background
  background: '#16213e',
  backgroundLight: '#1a1a2e',
  backgroundCard: '#1a1a2e',
  backgroundOverlay: 'rgba(22, 33, 62, 0.95)',

  // Accent
  accent: '#9b59b6',
  accentLight: '#af7ac5',

  // Status
  success: '#27ae60',
  warning: '#f39c12',
  error: '#e74c3c',
  info: '#3498db',

  // Alignment
  aligned: '#27ae60',
  drifting: '#f39c12',
  misaligned: '#e74c3c',

  // Agent States
  thinking: '#3498db',
  deciding: '#f39c12',
  executing: '#9b59b6',
  researching: '#1abc9c',
  waiting: '#95a5a6',
  completed: '#27ae60',
  error: '#e74c3c',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#888888',
  textMuted: '#666666',

  // Borders
  border: '#2a2a4e',
  borderLight: '#3a3a5e',
};

// Typography
export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
    mono: 'Menlo',
  },
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 24,
    hero: 32,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

// Spacing
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// Border Radius
export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

// Shadows
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  }),
};

// Agent Type Configurations
export const agentTypes = {
  clarifier: {
    color: '#3498db',
    icon: 'search',
    label: 'Clarifier',
    description: 'Helps clarify intent',
  },
  implementer: {
    color: '#9b59b6',
    icon: 'code',
    label: 'Implementer',
    description: 'Transforms intent to action',
  },
  verifier: {
    color: '#27ae60',
    icon: 'check-circle',
    label: 'Verifier',
    description: 'Verifies alignment',
  },
  researcher: {
    color: '#1abc9c',
    icon: 'book',
    label: 'Researcher',
    description: 'Gathers information',
  },
  coordinator: {
    color: '#f39c12',
    icon: 'git-branch',
    label: 'Coordinator',
    description: 'Coordinates agents',
  },
};

// Agent State Configurations
export const agentStates = {
  idle: {
    color: '#95a5a6',
    icon: 'pause-circle',
    label: 'Idle',
    animated: false,
  },
  thinking: {
    color: '#3498db',
    icon: 'brain',
    label: 'Thinking',
    animated: true,
    animation: 'pulse',
  },
  deciding: {
    color: '#f39c12',
    icon: 'git-branch',
    label: 'Deciding',
    animated: true,
    animation: 'pulse',
  },
  executing: {
    color: '#9b59b6',
    icon: 'zap',
    label: 'Executing',
    animated: true,
    animation: 'spin',
  },
  researching: {
    color: '#1abc9c',
    icon: 'search',
    label: 'Researching',
    animated: true,
    animation: 'bounce',
  },
  waiting: {
    color: '#95a5a6',
    icon: 'clock',
    label: 'Waiting',
    animated: true,
    animation: 'pulse',
  },
  completed: {
    color: '#27ae60',
    icon: 'check-circle',
    label: 'Completed',
    animated: false,
  },
  error: {
    color: '#e74c3c',
    icon: 'alert-circle',
    label: 'Error',
    animated: true,
    animation: 'shake',
  },
};

// Intent Type Configurations
export const intentTypes = {
  goal: {
    color: '#3498db',
    icon: 'target',
    label: 'Goal',
  },
  constraint: {
    color: '#e74c3c',
    icon: 'shield',
    label: 'Constraint',
  },
  context: {
    color: '#95a5a6',
    icon: 'info',
    label: 'Context',
  },
  value: {
    color: '#9b59b6',
    icon: 'star',
    label: 'Value',
  },
};

export default {
  colors,
  typography,
  spacing,
  radius,
  shadows,
  agentTypes,
  agentStates,
  intentTypes,
};
