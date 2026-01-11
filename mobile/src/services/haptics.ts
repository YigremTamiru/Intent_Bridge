/**
 * Haptic Feedback Service
 *
 * Provides tactile feedback for key events in the Intent Bridge.
 * Haptics create physical awareness of system state changes,
 * bridging the gap between digital and embodied experience.
 */

import * as Haptics from 'expo-haptics';

// Haptic feedback types mapped to Intent Bridge events
export type HapticEvent =
  | 'intent_captured'      // Human expresses intent
  | 'intent_refined'       // Intent undergoes refinement
  | 'alignment_shift'      // Alignment score changes
  | 'alignment_warning'    // Alignment drops below threshold
  | 'alignment_restored'   // Alignment returns to safe level
  | 'agent_activated'      // Agent begins processing
  | 'agent_completed'      // Agent finishes task
  | 'agent_error'          // Agent encounters error
  | 'evolution_step'       // Co-evolution step completes
  | 'connection_state'     // WebSocket connection changes
  | 'button_press'         // Standard UI interaction
  | 'toggle'               // Switch/toggle action
  | 'selection'            // Item selection
  | 'notification'         // System notification
  | 'success'              // Operation succeeded
  | 'error'                // Operation failed
  | 'warning';             // Warning state

// Haptic patterns for different events
const hapticPatterns: Record<HapticEvent, () => Promise<void>> = {
  // Intent events - medium feedback for human expression
  intent_captured: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },

  intent_refined: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  // Alignment events - distinctive patterns
  alignment_shift: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  alignment_warning: async () => {
    // Double pulse for warning
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await delay(100);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },

  alignment_restored: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },

  // Agent events - show system activity
  agent_activated: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  agent_completed: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },

  agent_error: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  },

  // Evolution events - significant moments
  evolution_step: async () => {
    // Rising pattern for evolution
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await delay(80);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await delay(80);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  },

  // Connection events
  connection_state: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  // UI interaction events
  button_press: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  },

  toggle: async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },

  selection: async () => {
    await Haptics.selectionAsync();
  },

  notification: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  },

  // Outcome events
  success: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },

  error: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  },

  warning: async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  },
};

// Utility delay function
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Settings for haptic feedback
let hapticsEnabled = true;

/**
 * Trigger haptic feedback for an event
 */
export async function triggerHaptic(event: HapticEvent): Promise<void> {
  if (!hapticsEnabled) return;

  try {
    const pattern = hapticPatterns[event];
    if (pattern) {
      await pattern();
    }
  } catch (error) {
    // Silently fail - haptics are enhancement, not critical
    console.debug('Haptic feedback unavailable:', error);
  }
}

/**
 * Enable or disable haptic feedback globally
 */
export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

/**
 * Check if haptics are enabled
 */
export function isHapticsEnabled(): boolean {
  return hapticsEnabled;
}

/**
 * Quick access haptic functions for common events
 */
export const haptics = {
  // Intent
  intentCaptured: () => triggerHaptic('intent_captured'),
  intentRefined: () => triggerHaptic('intent_refined'),

  // Alignment
  alignmentShift: () => triggerHaptic('alignment_shift'),
  alignmentWarning: () => triggerHaptic('alignment_warning'),
  alignmentRestored: () => triggerHaptic('alignment_restored'),

  // Agents
  agentActivated: () => triggerHaptic('agent_activated'),
  agentCompleted: () => triggerHaptic('agent_completed'),
  agentError: () => triggerHaptic('agent_error'),

  // Evolution
  evolutionStep: () => triggerHaptic('evolution_step'),

  // Connection
  connectionChanged: () => triggerHaptic('connection_state'),

  // UI
  buttonPress: () => triggerHaptic('button_press'),
  toggle: () => triggerHaptic('toggle'),
  selection: () => triggerHaptic('selection'),
  notification: () => triggerHaptic('notification'),

  // Outcomes
  success: () => triggerHaptic('success'),
  error: () => triggerHaptic('error'),
  warning: () => triggerHaptic('warning'),
};

/**
 * Hook for alignment-aware haptics
 * Triggers appropriate feedback based on alignment score changes
 */
export function handleAlignmentChange(
  previousScore: number,
  currentScore: number,
  threshold: number = 0.5
): void {
  if (!hapticsEnabled) return;

  const wasAligned = previousScore >= threshold;
  const isAligned = currentScore >= threshold;

  if (wasAligned && !isAligned) {
    // Dropped below threshold
    triggerHaptic('alignment_warning');
  } else if (!wasAligned && isAligned) {
    // Restored above threshold
    triggerHaptic('alignment_restored');
  } else if (Math.abs(currentScore - previousScore) > 0.1) {
    // Significant shift
    triggerHaptic('alignment_shift');
  }
}

/**
 * Create a haptic-enabled callback wrapper
 */
export function withHaptic<T extends (...args: any[]) => any>(
  event: HapticEvent,
  callback: T
): T {
  return ((...args: Parameters<T>) => {
    triggerHaptic(event);
    return callback(...args);
  }) as T;
}

export default haptics;
