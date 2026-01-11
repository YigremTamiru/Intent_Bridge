/**
 * Floating Glassbox Overlay
 *
 * A small, draggable window that shows agent activity in real-time.
 * Can be minimized to a small indicator or expanded for detail.
 * Always visible - the window into the nerve system.
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Icon, LogoIcon, EyeIcon } from './Icons';
import { AgentAvatar } from './AgentAvatar';
import { colors, shadows, spacing, radius } from '../theme';
import { useStore } from '../services/store';
import { haptics } from '../services/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MINIMIZED_SIZE = 56;
const EXPANDED_WIDTH = SCREEN_WIDTH * 0.85;
const EXPANDED_HEIGHT = 320;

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

  // Pan responder for dragging
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isExpanded,
      onMoveShouldSetPanResponder: () => !isExpanded,
      onPanResponderGrant: () => {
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
      // Expand to center
      Animated.parallel([
        Animated.spring(position.x, {
          toValue: (SCREEN_WIDTH - EXPANDED_WIDTH) / 2,
          useNativeDriver: false,
        }),
        Animated.spring(position.y, {
          toValue: (SCREEN_HEIGHT - EXPANDED_HEIGHT) / 2 - 50,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      // Return to corner
      Animated.parallel([
        Animated.spring(position.x, {
          toValue: SCREEN_WIDTH - MINIMIZED_SIZE - 16,
          useNativeDriver: false,
        }),
        Animated.spring(position.y, {
          toValue: SCREEN_HEIGHT - MINIMIZED_SIZE - 120,
          useNativeDriver: false,
        }),
      ]).start();
    }
    setIsExpanded(!isExpanded);
  };

  // Get active agents
  const agents = glassbox?.agents || [];
  const activeAgents = agents.filter(
    (a) => a.status?.is_active || a.status?.label !== 'Idle'
  );
  const events = glassbox?.events?.slice(-5) || [];

  // Minimized view - just a floating button with status
  if (!isExpanded) {
    return (
      <Animated.View
        style={[
          styles.minimized,
          {
            transform: [
              { translateX: position.x },
              { translateY: position.y },
            ],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={[
            styles.minimizedButton,
            connected ? styles.connected : styles.disconnected,
          ]}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          {/* Logo */}
          <LogoIcon size={28} color={colors.textPrimary} />

          {/* Activity indicator */}
          {activeAgents.length > 0 && (
            <View style={styles.activityBadge}>
              <Text style={styles.activityCount}>{activeAgents.length}</Text>
            </View>
          )}

          {/* Alignment ring */}
          <View
            style={[
              styles.alignmentRing,
              { borderColor: glassbox?.alignment?.color || colors.aligned },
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
        },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <EyeIcon size={20} color={colors.textPrimary} />
          <Text style={styles.headerTitle}>Glassbox</Text>
        </View>
        <View style={styles.headerRight}>
          <View
            style={[
              styles.alignmentBadge,
              { backgroundColor: (glassbox?.alignment?.color || colors.aligned) + '30' },
            ]}
          >
            <Text
              style={[
                styles.alignmentText,
                { color: glassbox?.alignment?.color || colors.aligned },
              ]}
            >
              {glassbox?.alignment?.percentage || '100%'}
            </Text>
          </View>
          <TouchableOpacity onPress={toggleExpand} style={styles.closeButton}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Agents Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Agents</Text>
          {agents.length > 0 ? (
            <View style={styles.agentsGrid}>
              {agents.map((agent) => (
                <View key={agent.id} style={styles.agentItem}>
                  <AgentAvatar
                    agentId={agent.id}
                    agentType={agent.type_label?.toLowerCase() as any || 'clarifier'}
                    state={agent.status?.label?.toLowerCase() as any || 'idle'}
                    size="small"
                    showLabel={true}
                  />
                  {agent.thought_bubble?.visible && (
                    <Text style={styles.miniThought} numberOfLines={1}>
                      {agent.thought_bubble.text}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No active agents</Text>
          )}
        </View>

        {/* Recent Events */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {events.length > 0 ? (
            events.map((event, index) => (
              <View key={event.id || index} style={styles.eventItem}>
                <View
                  style={[
                    styles.eventDot,
                    { backgroundColor: event.style?.color || colors.info },
                  ]}
                />
                <View style={styles.eventContent}>
                  <Text style={styles.eventSource}>{event.source}</Text>
                  <Text style={styles.eventMessage} numberOfLines={1}>
                    {typeof event.message === 'string'
                      ? event.message
                      : JSON.stringify(event.message).slice(0, 50)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No recent events</Text>
          )}
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View
          style={[
            styles.connectionDot,
            { backgroundColor: connected ? colors.success : colors.error },
          ]}
        />
        <Text style={styles.footerText}>
          {connected ? 'Live' : 'Disconnected'}
        </Text>
        <TouchableOpacity
          style={styles.expandButton}
          onPress={onExpand}
        >
          <Text style={styles.expandText}>Full View →</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  minimized: {
    position: 'absolute',
    zIndex: 1000,
  },
  minimizedButton: {
    width: MINIMIZED_SIZE,
    height: MINIMIZED_SIZE,
    borderRadius: MINIMIZED_SIZE / 2,
    backgroundColor: colors.backgroundOverlay,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    ...shadows.lg,
  },
  connected: {
    borderColor: colors.primary,
  },
  disconnected: {
    borderColor: colors.error,
  },
  activityBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.warning,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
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
    width: MINIMIZED_SIZE + 8,
    height: MINIMIZED_SIZE + 8,
    borderRadius: (MINIMIZED_SIZE + 8) / 2,
    borderWidth: 2,
    opacity: 0.5,
  },
  expanded: {
    position: 'absolute',
    width: EXPANDED_WIDTH,
    height: EXPANDED_HEIGHT,
    backgroundColor: colors.backgroundOverlay,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 1000,
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  alignmentBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  alignmentText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: -2,
  },
  content: {
    flex: 1,
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  agentsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  agentItem: {
    alignItems: 'center',
    width: 60,
  },
  miniThought: {
    color: colors.textMuted,
    fontSize: 8,
    marginTop: 2,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    padding: spacing.md,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  eventDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  eventContent: {
    flex: 1,
  },
  eventSource: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '500',
  },
  eventMessage: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
    flex: 1,
  },
  expandButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  expandText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '500',
  },
});

export default FloatingGlassbox;
