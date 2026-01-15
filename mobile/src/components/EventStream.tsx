/**
 * EventStream Component
 *
 * Real-time event feed showing the nerve system activity.
 * Features filtering, importance indicators, and smooth animations.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  TouchableOpacity,
  Easing,
} from 'react-native';
import { colors, spacing, radius, shadows } from '../theme';

interface EventItem {
  id: string;
  type: string;
  source: string;
  message: string;
  timestamp: string;
  time_ago: string;
  style: {
    importance: string;
    icon: string;
    color: string;
  };
}

interface EventStreamProps {
  events: EventItem[];
  maxItems?: number;
  showFilter?: boolean;
  compact?: boolean;
  onEventPress?: (event: EventItem) => void;
}

// Event type icons
const EVENT_ICONS: Record<string, string> = {
  brain: '🧠',
  check: '✓',
  zap: '⚡',
  play: '▶',
  'check-circle': '✅',
  'alert-circle': '⚠️',
  target: '🎯',
  edit: '✏️',
  'git-branch': '🔀',
  shield: '🛡️',
  activity: '📊',
  'alert-triangle': '⚠️',
  user: '👤',
  cpu: '🤖',
  info: 'ℹ️',
};

// Animated event item
const AnimatedEventItem: React.FC<{
  event: EventItem;
  isNew?: boolean;
  compact?: boolean;
  onPress?: () => void;
}> = ({ event, isNew = false, compact = false, onPress }) => {
  const slideAnim = useRef(new Animated.Value(isNew ? -20 : 0)).current;
  const opacityAnim = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isNew) {
      // Slide in animation
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Pulse for critical events
      if (event.style.importance === 'critical') {
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: false,
          }),
        ]).start();
      }
    }
  }, [isNew, event.style.importance]);

  const icon = EVENT_ICONS[event.style.icon] || EVENT_ICONS.info;

  // Dot style based on importance
  const getDotStyle = () => {
    switch (event.style.importance) {
      case 'critical':
        return styles.dotCritical;
      case 'high':
        return styles.dotHigh;
      case 'low':
        return styles.dotLow;
      default:
        return styles.dotNormal;
    }
  };

  const pulseBackground = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', event.style.color + '20'],
  });

  if (compact) {
    return (
      <Animated.View
        style={[
          styles.compactItem,
          {
            transform: [{ translateY: slideAnim }],
            opacity: opacityAnim,
          },
        ]}
      >
        <View style={[styles.dot, getDotStyle(), { backgroundColor: event.style.color }]} />
        <Text style={styles.compactMessage} numberOfLines={1}>
          {event.message}
        </Text>
        <Text style={styles.compactTime}>{event.time_ago}</Text>
      </Animated.View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
    >
      <Animated.View
        style={[
          styles.eventItem,
          {
            transform: [{ translateY: slideAnim }],
            opacity: opacityAnim,
            backgroundColor: pulseBackground,
          },
        ]}
      >
        <View style={styles.eventLeft}>
          <View style={[styles.dot, getDotStyle(), { backgroundColor: event.style.color }]} />
          <View style={styles.iconContainer}>
            <Text style={styles.eventIcon}>{icon}</Text>
          </View>
        </View>

        <View style={styles.eventContent}>
          <View style={styles.eventHeader}>
            <Text style={[styles.eventType, { color: event.style.color }]}>
              {event.type.replace(/\./g, ' ').toUpperCase()}
            </Text>
            <Text style={styles.eventTime}>{event.time_ago}</Text>
          </View>
          <Text style={styles.eventMessage}>{event.message}</Text>
          <Text style={styles.eventSource}>from {event.source}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

// Filter button
const FilterButton: React.FC<{
  label: string;
  active: boolean;
  onPress: () => void;
}> = ({ label, active, onPress }) => (
  <TouchableOpacity
    style={[styles.filterButton, active && styles.filterButtonActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.filterText, active && styles.filterTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export const EventStream: React.FC<EventStreamProps> = ({
  events,
  maxItems = 20,
  showFilter = true,
  compact = false,
  onEventPress,
}) => {
  const [filter, setFilter] = useState<string | null>(null);
  const [prevEventCount, setPrevEventCount] = useState(events.length);

  // Track new events for animation
  const newEventIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Mark new events
    if (events.length > prevEventCount) {
      const newEvents = events.slice(0, events.length - prevEventCount);
      newEvents.forEach((e) => newEventIds.current.add(e.id));

      // Clear new status after animation
      setTimeout(() => {
        newEventIds.current.clear();
      }, 500);
    }
    setPrevEventCount(events.length);
  }, [events.length]);

  // Filter events
  const filteredEvents = filter
    ? events.filter((e) => e.type.includes(filter))
    : events;

  const displayEvents = filteredEvents.slice(0, maxItems);

  // Get unique event categories
  const categories = Array.from(
    new Set(events.map((e) => e.type.split('.')[0]))
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Event Stream</Text>
        <View style={styles.liveIndicator}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {/* Filter Bar */}
      {showFilter && categories.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
          contentContainerStyle={styles.filterContent}
        >
          <FilterButton
            label="All"
            active={filter === null}
            onPress={() => setFilter(null)}
          />
          {categories.map((cat) => (
            <FilterButton
              key={cat}
              label={cat.charAt(0).toUpperCase() + cat.slice(1)}
              active={filter === cat}
              onPress={() => setFilter(cat)}
            />
          ))}
        </ScrollView>
      )}

      {/* Event List */}
      <ScrollView
        style={styles.eventList}
        showsVerticalScrollIndicator={false}
      >
        {displayEvents.length > 0 ? (
          displayEvents.map((event) => (
            <AnimatedEventItem
              key={event.id}
              event={event}
              isNew={newEventIds.current.has(event.id)}
              compact={compact}
              onPress={onEventPress ? () => onEventPress(event) : undefined}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyText}>No events yet</Text>
            <Text style={styles.emptySubtext}>
              Events will appear here as the system processes
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {events.length} total events
        </Text>
      </View>
    </View>
  );
};

// Mini version for floating glassbox
export const EventStreamMini: React.FC<{
  events: EventItem[];
  maxItems?: number;
}> = ({ events, maxItems = 5 }) => (
  <View style={styles.miniContainer}>
    {events.slice(0, maxItems).map((event) => (
      <View key={event.id} style={styles.miniItem}>
        <View
          style={[
            styles.miniDot,
            { backgroundColor: event.style.color },
          ]}
        />
        <Text style={styles.miniMessage} numberOfLines={1}>
          {event.message}
        </Text>
        <Text style={styles.miniTime}>{event.time_ago}</Text>
      </View>
    ))}
    {events.length === 0 && (
      <Text style={styles.miniEmpty}>No recent events</Text>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  liveText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '500',
  },
  filterBar: {
    maxHeight: 40,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterContent: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    flexDirection: 'row',
  },
  filterButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  filterButtonActive: {
    backgroundColor: colors.primary + '30',
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  filterTextActive: {
    color: colors.primary,
  },
  eventList: {
    flex: 1,
    padding: spacing.sm,
  },
  eventItem: {
    flexDirection: 'row',
    padding: spacing.sm,
    marginBottom: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  eventLeft: {
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  dotNormal: {},
  dotHigh: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotCritical: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.error,
  },
  dotLow: {
    opacity: 0.5,
  },
  iconContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventIcon: {
    fontSize: 14,
  },
  eventContent: {
    flex: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  eventType: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  eventTime: {
    color: colors.textMuted,
    fontSize: 10,
  },
  eventMessage: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  eventSource: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  compactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border + '50',
  },
  compactMessage: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    marginLeft: spacing.sm,
  },
  compactTime: {
    color: colors.textMuted,
    fontSize: 10,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  emptySubtext: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  footer: {
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 11,
  },
  // Mini styles
  miniContainer: {
    padding: spacing.xs,
  },
  miniItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  miniMessage: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 11,
  },
  miniTime: {
    color: colors.textMuted,
    fontSize: 10,
  },
  miniEmpty: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    padding: spacing.sm,
  },
});

export default EventStream;
