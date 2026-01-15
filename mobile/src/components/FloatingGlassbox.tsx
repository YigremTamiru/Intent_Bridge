/**
 * Floating Glassbox Overlay
 *
 * A small, draggable window that shows agent activity in real-time.
 * Can be minimized to a small indicator or expanded for detail.
 * Always visible - the window into the nerve system.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
  ScrollView,
  Easing,
} from 'react-native';
import { Icon, LogoIcon, EyeIcon } from './Icons';
import { AgentAvatar } from './AgentAvatar';
import { AlignmentRing } from './AlignmentRing';
import { colors, shadows, spacing, radius } from '../theme';
import { useStore } from '../services/store';
import { haptics } from '../services/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MINIMIZED_SIZE = 60;
const EXPANDED_WIDTH = SCREEN_WIDTH * 0.88;
const EXPANDED_HEIGHT = 360;

// Format event message for display (no raw JSON)
const formatEventMessage = (event: any): string => {
  if (typeof event.message === 'string') {
    return event.message;
  }

  if (event.message && typeof event.message === 'object') {
    if (event.message.message) return event.message.message;
    if (event.message.text) return event.message.text;
    if (event.message.content) return event.message.content;
    if (event.message.clarity !== undefined) {
      return `Clarity: ${(event.message.clarity * 100).toFixed(0)}%`;
    }
    if (event.message.intent) return `Intent: ${event.message.intent}`;
    if (event.message.action) return `Action: ${event.message.action}`;
    if (event.message.thought) return event.message.thought;
    if (event.message.decision) return event.message.decision;

    const keys = Object.keys(event.message);
    if (keys.length > 0) {
      const firstKey = keys[0];
      const value = event.message[firstKey];
      if (typeof value === 'string') return value;
      if (typeof value === 'number') return `${firstKey}: ${value}`;
    }
  }

  return event.type || 'Event';
};

// Get status color based on agent state
const getStatusColor = (status: any): string => {
  const label = status?.label?.toLowerCase() || 'idle';
  switch (label) {
    case 'thinking': return colors.info;
    case 'deciding': return colors.warning;
    case 'executing': return colors.accent;
    case 'completed': return colors.success;
    case 'error': return colors.error;
    default: return colors.textMuted;
  }
};

interface FloatingGlassboxProps {
  onExpand?: () => void;
}

export const FloatingGlassbox: React.FC<FloatingGlassboxProps> = ({ onExpand }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [position] = useState({
    x: new Animated.Value(SCREEN_WIDTH - MINIMIZED_SIZE - 16),
    y: new Animated.Value(SCREEN_HEIGHT - MINIMIZED_SIZE - 120),
  });

  const glassbox = useStore((state) => state.glassbox);
  const connected = useStore((state) => state.connected);

  // Animation refs
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;

  // Get agents and events
  const agents = glassbox?.agents || [];
  const activeAgents = agents.filter(
    (a: any) => a.status?.is_active || a.status?.label?.toLowerCase() !== 'idle'
  );
  const events = glassbox?.events?.slice(-6) || [];
  const alignmentScore = glassbox?.alignment?.score || 1;

  // Pulse animation when agents are active
  useEffect(() => {
    if (activeAgents.length > 0 && !isExpanded) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
      glowAnim.setValue(0);
    }
  }, [activeAgents.length, isExpanded]);

  // Pan responder for dragging
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isExpanded,
      onMoveShouldSetPanResponder: () => !isExpanded,
      onPanResponderGrant: () => {
        haptics.selection();
        position.x.setOffset((position.x as any)._value);
        position.y.setOffset((position.y as any)._value);
      },
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {
        position.x.flattenOffset();
        position.y.flattenOffset();
      },
    })
  ).current;

  const toggleExpand = () => {
    haptics.toggle();

    if (!isExpanded) {
      // Expand to center with spring animation
      Animated.parallel([
        Animated.spring(position.x, {
          toValue: (SCREEN_WIDTH - EXPANDED_WIDTH) / 2,
          tension: 60,
          friction: 10,
          useNativeDriver: false,
        }),
        Animated.spring(position.y, {
          toValue: (SCREEN_HEIGHT - EXPANDED_HEIGHT) / 2 - 50,
          tension: 60,
          friction: 10,
          useNativeDriver: false,
        }),
        Animated.timing(expandAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      // Return to corner
      Animated.parallel([
        Animated.spring(position.x, {
          toValue: SCREEN_WIDTH - MINIMIZED_SIZE - 16,
          tension: 60,
          friction: 10,
          useNativeDriver: false,
        }),
        Animated.spring(position.y, {
          toValue: SCREEN_HEIGHT - MINIMIZED_SIZE - 120,
          tension: 60,
          friction: 10,
          useNativeDriver: false,
        }),
        Animated.timing(expandAnim, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: false,
        }),
      ]).start();
    }
    setIsExpanded(!isExpanded);
  };

  // Minimized view - pulsing floating button
  if (!isExpanded) {
    const glowColor = activeAgents.length > 0 ? colors.warning : colors.primary;

    return (
      <Animated.View
        style={[
          styles.minimized,
          {
            transform: [
              { translateX: position.x },
              { translateY: position.y },
              { scale: pulseAnim },
            ],
            shadowColor: glowColor,
            shadowOpacity: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 0.8],
            }),
            shadowRadius: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 20],
            }),
          },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={[
            styles.minimizedButton,
            { borderColor: connected ? colors.primary : colors.error },
          ]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          {/* Logo */}
          <View style={styles.logoWrapper}>
            <Text style={styles.logoText}>IB</Text>
          </View>

          {/* Activity indicator */}
          {activeAgents.length > 0 && (
            <View style={styles.activityBadge}>
              <Text style={styles.activityCount}>{activeAgents.length}</Text>
            </View>
          )}

          {/* Mini alignment ring */}
          <View
            style={[
              styles.alignmentRing,
              {
                borderColor: alignmentScore >= 0.8 ? colors.success :
                  alignmentScore >= 0.5 ? colors.warning : colors.error,
              },
            ]}
          />
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // Expanded view - the full glassbox
  return (
    <Animated.View
      style={[
        styles.expanded,
        {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
          ],
          opacity: expandAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }),
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <EyeIcon size={18} color={colors.primary} />
          </View>
          <Text style={styles.headerTitle}>Glassbox</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.alignmentContainer}>
            <AlignmentRing
              score={alignmentScore}
              size={36}
              strokeWidth={3}
              showLabel={false}
              showPercentage={true}
            />
          </View>
          <TouchableOpacity
            onPress={toggleExpand}
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Agents Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AGENTS</Text>
          {agents.length > 0 ? (
            <View style={styles.agentsGrid}>
              {agents.map((agent: any) => (
                <View key={agent.id} style={styles.agentItem}>
                  <View style={styles.agentAvatarContainer}>
                    <AgentAvatar
                      agentId={agent.id}
                      agentType={agent.type_label?.toLowerCase() as any || 'clarifier'}
                      state={agent.status?.label?.toLowerCase() as any || 'idle'}
                      size="small"
                      showLabel={false}
                    />
                    <View
                      style={[
                        styles.agentStatusDot,
                        { backgroundColor: getStatusColor(agent.status) },
                      ]}
                    />
                  </View>
                  <Text style={styles.agentName} numberOfLines={1}>
                    {agent.name}
                  </Text>
                  <Text
                    style={[
                      styles.agentStatus,
                      { color: getStatusColor(agent.status) },
                    ]}
                  >
                    {agent.status?.label || 'Idle'}
                  </Text>
                  {agent.thought_bubble?.visible && (
                    <Text style={styles.miniThought} numberOfLines={1}>
                      {agent.thought_bubble.text}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🤖</Text>
              <Text style={styles.emptyText}>No agents active</Text>
            </View>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Recent Events */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>RECENT ACTIVITY</Text>
          {events.length > 0 ? (
            events.map((event: any, index: number) => (
              <View key={event.id || index} style={styles.eventItem}>
                <View
                  style={[
                    styles.eventDot,
                    { backgroundColor: event.style?.color || colors.info },
                  ]}
                />
                <View style={styles.eventContent}>
                  <View style={styles.eventHeader}>
                    <Text style={[styles.eventSource, { color: event.style?.color || colors.info }]}>
                      {event.source}
                    </Text>
                    <Text style={styles.eventTime}>{event.time_ago}</Text>
                  </View>
                  <Text style={styles.eventMessage} numberOfLines={2}>
                    {formatEventMessage(event)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>No recent events</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          <View
            style={[
              styles.connectionDot,
              { backgroundColor: connected ? colors.success : colors.error },
            ]}
          />
          <Text style={styles.footerText}>
            {connected ? 'Live' : 'Disconnected'}
          </Text>
          {events.length > 0 && (
            <Text style={styles.eventCount}>
              • {glassbox?.meta?.total_events || events.length} events
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.fullViewButton}
          onPress={() => {
            haptics.selection();
            onExpand?.();
          }}
        >
          <Text style={styles.fullViewText}>Full View</Text>
          <Text style={styles.fullViewArrow}>→</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  minimized: {
    position: 'absolute',
    zIndex: 1000,
    shadowOffset: { width: 0, height: 0 },
    elevation: 15,
  },
  minimizedButton: {
    width: MINIMIZED_SIZE,
    height: MINIMIZED_SIZE,
    borderRadius: MINIMIZED_SIZE / 2,
    backgroundColor: colors.backgroundCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    ...shadows.lg,
  },
  logoWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 1,
  },
  activityBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.warning,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.background,
  },
  activityCount: {
    color: colors.background,
    fontSize: 10,
    fontWeight: 'bold',
  },
  alignmentRing: {
    position: 'absolute',
    width: MINIMIZED_SIZE + 10,
    height: MINIMIZED_SIZE + 10,
    borderRadius: (MINIMIZED_SIZE + 10) / 2,
    borderWidth: 2,
    opacity: 0.6,
  },
  expanded: {
    position: 'absolute',
    width: EXPANDED_WIDTH,
    height: EXPANDED_HEIGHT,
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 1000,
    overflow: 'hidden',
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  alignmentContainer: {
    marginRight: spacing.xs,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '600',
    marginTop: -2,
  },
  content: {
    flex: 1,
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  agentsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  agentItem: {
    alignItems: 'center',
    width: 70,
  },
  agentAvatarContainer: {
    position: 'relative',
    marginBottom: spacing.xs,
  },
  agentStatusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.backgroundCard,
  },
  agentName: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  agentStatus: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 1,
  },
  miniThought: {
    color: colors.textMuted,
    fontSize: 8,
    marginTop: 2,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.md,
  },
  emptyIcon: {
    fontSize: 24,
    marginBottom: spacing.xs,
    opacity: 0.5,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
    marginRight: spacing.sm,
  },
  eventContent: {
    flex: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 1,
  },
  eventSource: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  eventTime: {
    color: colors.textMuted,
    fontSize: 9,
  },
  eventMessage: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  eventCount: {
    color: colors.textMuted,
    fontSize: 11,
    marginLeft: spacing.xs,
  },
  fullViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  fullViewText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  fullViewArrow: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default FloatingGlassbox;
