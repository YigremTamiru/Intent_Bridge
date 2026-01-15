/**
 * AgentCard Component
 *
 * Displays an agent with real-time status, thinking process, and decisions.
 * Features animated states and visual feedback for the nerve system.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { AgentAvatar } from './AgentAvatar';
import { colors, spacing, radius, shadows } from '../theme';

interface AgentCardProps {
  id: string;
  name: string;
  type: string;
  status: {
    label: string;
    color: string;
    is_active: boolean;
  };
  thought_bubble?: {
    visible: boolean;
    text: string;
  };
  decision_display?: {
    visible: boolean;
    text: string;
    confidence: number;
    confidence_bar: {
      width: string;
      color: string;
    };
  };
  alignment_indicator?: {
    score: number;
    level: string;
    color: string;
  };
  compact?: boolean;
}

// Typewriter effect for thoughts
const TypewriterText: React.FC<{ text: string; speed?: number }> = ({
  text,
  speed = 25,
}) => {
  const [displayText, setDisplayText] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    setDisplayText('');
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayText(text.slice(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
        // Blink cursor a few times then hide
        setTimeout(() => setShowCursor(false), 1000);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <Text style={styles.thoughtText}>
      {displayText}
      {showCursor && <Text style={styles.cursor}>|</Text>}
    </Text>
  );
};

// Animated progress bar
const AnimatedBar: React.FC<{
  value: number;
  color: string;
  height?: number;
}> = ({ value, color, height = 4 }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: value,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [value]);

  return (
    <View style={[styles.barContainer, { height }]}>
      <Animated.View
        style={[
          styles.barFill,
          {
            height,
            backgroundColor: color,
            width: widthAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
};

export const AgentCard: React.FC<AgentCardProps> = ({
  id,
  name,
  type,
  status,
  thought_bubble,
  decision_display,
  alignment_indicator,
  compact = false,
}) => {
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Glow animation when active
  useEffect(() => {
    if (status.is_active) {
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

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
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
    } else {
      glowAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [status.is_active]);

  const glowStyle = {
    shadowColor: status.color,
    shadowOpacity: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.1, 0.5],
    }),
    shadowRadius: glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [4, 12],
    }),
  };

  if (compact) {
    return (
      <Animated.View
        style={[
          styles.compactCard,
          { borderColor: status.color },
          status.is_active && glowStyle,
          { transform: [{ scale: pulseAnim }] },
        ]}
      >
        <AgentAvatar
          agentId={id}
          agentType={type.toLowerCase() as any}
          state={status.label.toLowerCase() as any}
          size="small"
          showLabel={false}
        />
        <View style={styles.compactInfo}>
          <Text style={styles.compactName}>{name}</Text>
          <View style={[styles.statusBadge, { backgroundColor: status.color + '30' }]}>
            <View style={[styles.statusDot, { backgroundColor: status.color }]} />
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        </View>
        {thought_bubble?.visible && (
          <Text style={styles.compactThought} numberOfLines={1}>
            {thought_bubble.text}
          </Text>
        )}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.card,
        { borderColor: status.color },
        status.is_active && glowStyle,
        { transform: [{ scale: pulseAnim }] },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <AgentAvatar
          agentId={id}
          agentType={type.toLowerCase() as any}
          state={status.label.toLowerCase() as any}
          size="medium"
          showLabel={false}
        />
        <View style={styles.headerInfo}>
          <Text style={styles.agentName}>{name}</Text>
          <Text style={styles.agentType}>{type}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status.color + '30' }]}>
          <View style={[styles.statusDot, { backgroundColor: status.color }]} />
          <Text style={[styles.statusText, { color: status.color }]}>
            {status.label}
          </Text>
        </View>
      </View>

      {/* Thought Bubble */}
      {thought_bubble?.visible && thought_bubble.text && (
        <View style={styles.thoughtSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionIcon}>💭</Text>
            <Text style={styles.sectionLabel}>Thinking</Text>
          </View>
          <View style={styles.thoughtBubble}>
            <TypewriterText text={thought_bubble.text} />
          </View>
        </View>
      )}

      {/* Decision Display */}
      {decision_display?.visible && decision_display.text && (
        <View style={styles.decisionSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionIcon}>💡</Text>
            <Text style={styles.sectionLabel}>Decision</Text>
          </View>
          <Text style={styles.decisionText}>{decision_display.text}</Text>
          <View style={styles.confidenceRow}>
            <Text style={styles.confidenceLabel}>Confidence</Text>
            <AnimatedBar
              value={decision_display.confidence}
              color={decision_display.confidence_bar.color}
            />
            <Text style={styles.confidenceValue}>
              {Math.round(decision_display.confidence * 100)}%
            </Text>
          </View>
        </View>
      )}

      {/* Alignment Indicator */}
      {alignment_indicator && (
        <View style={styles.alignmentRow}>
          <Text style={styles.alignmentLabel}>Alignment</Text>
          <AnimatedBar
            value={alignment_indicator.score}
            color={alignment_indicator.color}
          />
          <Text style={[styles.alignmentValue, { color: alignment_indicator.color }]}>
            {Math.round(alignment_indicator.score * 100)}%
          </Text>
        </View>
      )}
    </Animated.View>
  );
};

// Compact row variant for lists
export const AgentRow: React.FC<AgentCardProps> = (props) => (
  <AgentCard {...props} compact={true} />
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  compactCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  agentName: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  agentType: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  compactInfo: {
    flex: 1,
  },
  compactName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '500',
  },
  compactThought: {
    color: colors.textMuted,
    fontSize: 11,
    flex: 1,
    textAlign: 'right',
  },
  thoughtSection: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionIcon: {
    fontSize: 12,
    marginRight: spacing.xs,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thoughtBubble: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  thoughtText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  cursor: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  decisionSection: {
    marginBottom: spacing.md,
  },
  decisionText: {
    color: colors.textPrimary,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confidenceLabel: {
    color: colors.textMuted,
    fontSize: 11,
    width: 70,
  },
  confidenceValue: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    width: 35,
    textAlign: 'right',
  },
  barContainer: {
    flex: 1,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    borderRadius: 2,
  },
  alignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  alignmentLabel: {
    color: colors.textMuted,
    fontSize: 11,
    width: 70,
  },
  alignmentValue: {
    fontSize: 11,
    fontWeight: '600',
    width: 35,
    textAlign: 'right',
  },
});

export default AgentCard;
