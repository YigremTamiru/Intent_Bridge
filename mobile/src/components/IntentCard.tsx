/**
 * IntentCard Component
 *
 * Displays an intent with uncertainty visualization (four-way opacity),
 * evolution history, and verification status.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Easing,
} from 'react-native';
import { colors, spacing, radius, shadows } from '../theme';

interface IntentCardProps {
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
  status_badge?: {
    text: string;
    color: string;
  };
  uncertainty_bars: {
    human: {
      width: string;
      label: string;
    };
    machine: {
      width: string;
      label: string;
    };
  };
  transformations?: {
    count: number;
    has_history: boolean;
  };
  verified_badge?: {
    visible: boolean;
    score: string;
  };
  onPress?: () => void;
}

// Animated uncertainty bar with spring physics
const UncertaintyBar: React.FC<{
  label: string;
  percentage: number;
  color: string;
  icon: string;
}> = ({ label, percentage, color, icon }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate width with spring
    Animated.spring(widthAnim, {
      toValue: percentage,
      tension: 40,
      friction: 8,
      useNativeDriver: false,
    }).start();

    // Pulse glow if uncertainty is high (>50%)
    if (percentage > 50) {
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
    }
  }, [percentage]);

  return (
    <View style={styles.uncertaintyRow}>
      <View style={styles.uncertaintyLabel}>
        <Text style={styles.uncertaintyIcon}>{icon}</Text>
        <Text style={styles.uncertaintyText}>{label}</Text>
      </View>
      <View style={styles.barOuter}>
        <Animated.View
          style={[
            styles.barInner,
            {
              width: widthAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: color,
            },
          ]}
        />
        {/* Uncertainty warning glow */}
        {percentage > 50 && (
          <Animated.View
            style={[
              styles.barGlow,
              {
                opacity: glowAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.2, 0.5],
                }),
                backgroundColor: color,
              },
            ]}
          />
        )}
      </View>
      <Text style={[styles.percentageText, { color }]}>
        {Math.round(percentage)}%
      </Text>
    </View>
  );
};

// Badge component
const Badge: React.FC<{
  text: string;
  color: string;
  filled?: boolean;
}> = ({ text, color, filled = false }) => (
  <View
    style={[
      styles.badge,
      {
        backgroundColor: filled ? color : color + '20',
        borderColor: color,
      },
    ]}
  >
    <Text
      style={[
        styles.badgeText,
        { color: filled ? colors.textPrimary : color },
      ]}
    >
      {text}
    </Text>
  </View>
);

export const IntentCard: React.FC<IntentCardProps> = ({
  id,
  content,
  type_badge,
  source_badge,
  status_badge,
  uncertainty_bars,
  transformations,
  verified_badge,
  onPress,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Parse percentage from width string (e.g., "30%" -> 30)
  const parsePercentage = (width: string): number => {
    const match = width.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const humanUncertainty = parsePercentage(uncertainty_bars.human.width);
  const machineUncertainty = parsePercentage(uncertainty_bars.machine.width);

  // Calculate clarity (inverse of uncertainty)
  const humanClarity = 100 - humanUncertainty;
  const machineClarity = 100 - machineUncertainty;

  // Determine border color based on overall clarity
  const avgClarity = (humanClarity + machineClarity) / 2;
  const borderColor =
    avgClarity >= 80 ? colors.success :
    avgClarity >= 50 ? colors.warning :
    colors.error;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      tension: 200,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 200,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const CardContent = (
    <Animated.View
      style={[
        styles.card,
        { borderLeftColor: borderColor, transform: [{ scale: scaleAnim }] },
      ]}
    >
      {/* Header with badges */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge text={type_badge.text} color={type_badge.color} />
          <Badge
            text={source_badge.text}
            color={source_badge.is_human ? colors.primary : colors.accent}
          />
          {status_badge && (
            <Badge text={status_badge.text} color={status_badge.color} />
          )}
        </View>
        {verified_badge?.visible && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedIcon}>✓</Text>
            <Text style={styles.verifiedText}>{verified_badge.score}</Text>
          </View>
        )}
      </View>

      {/* Intent Content */}
      <Text style={styles.contentText}>{content}</Text>

      {/* Clarity Metrics (inverted uncertainty) */}
      <View style={styles.claritySection}>
        <Text style={styles.clarityTitle}>Clarity Metrics</Text>
        <UncertaintyBar
          label="Human Expression"
          percentage={humanClarity}
          color={colors.primary}
          icon="👤"
        />
        <UncertaintyBar
          label="Machine Understanding"
          percentage={machineClarity}
          color={colors.accent}
          icon="🤖"
        />
      </View>

      {/* Evolution indicator */}
      {transformations && transformations.count > 0 && (
        <View style={styles.evolutionRow}>
          <Text style={styles.evolutionIcon}>🔄</Text>
          <Text style={styles.evolutionText}>
            Evolved {transformations.count}x
          </Text>
          {transformations.has_history && (
            <Text style={styles.evolutionLink}>View history →</Text>
          )}
        </View>
      )}
    </Animated.View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={1}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {CardContent}
      </TouchableOpacity>
    );
  }

  return CardContent;
};

// Compact version for lists
export const IntentRow: React.FC<IntentCardProps> = ({
  content,
  type_badge,
  source_badge,
  uncertainty_bars,
  verified_badge,
}) => {
  const humanUncertainty = parseInt(uncertainty_bars.human.width) || 30;
  const machineUncertainty = parseInt(uncertainty_bars.machine.width) || 50;
  const avgClarity = 100 - (humanUncertainty + machineUncertainty) / 2;

  return (
    <View style={styles.rowCard}>
      <View style={styles.rowHeader}>
        <Badge text={type_badge.text} color={type_badge.color} />
        <Badge
          text={source_badge.text}
          color={source_badge.is_human ? colors.primary : colors.accent}
        />
      </View>
      <Text style={styles.rowContent} numberOfLines={2}>
        {content}
      </Text>
      <View style={styles.rowFooter}>
        <View style={styles.miniBarContainer}>
          <View
            style={[
              styles.miniBar,
              {
                width: `${avgClarity}%`,
                backgroundColor:
                  avgClarity >= 80 ? colors.success :
                  avgClarity >= 50 ? colors.warning :
                  colors.error,
              },
            ]}
          />
        </View>
        <Text style={styles.rowClarity}>{Math.round(avgClarity)}%</Text>
        {verified_badge?.visible && (
          <Text style={styles.rowVerified}>✓</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.lg,
    borderLeftWidth: 4,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  verifiedIcon: {
    color: colors.success,
    fontSize: 12,
    marginRight: 2,
  },
  verifiedText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '600',
  },
  contentText: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  claritySection: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  clarityTitle: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  uncertaintyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  uncertaintyLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 140,
  },
  uncertaintyIcon: {
    fontSize: 12,
    marginRight: spacing.xs,
  },
  uncertaintyText: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  barOuter: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  barInner: {
    height: '100%',
    borderRadius: 3,
  },
  barGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 3,
  },
  percentageText: {
    fontSize: 11,
    fontWeight: '600',
    width: 35,
    textAlign: 'right',
  },
  evolutionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  evolutionIcon: {
    fontSize: 12,
    marginRight: spacing.xs,
  },
  evolutionText: {
    color: colors.textMuted,
    fontSize: 12,
    flex: 1,
  },
  evolutionLink: {
    color: colors.primary,
    fontSize: 12,
  },
  // Row styles
  rowCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  rowHeader: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  rowContent: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  rowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  miniBarContainer: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
  },
  miniBar: {
    height: '100%',
    borderRadius: 2,
  },
  rowClarity: {
    color: colors.textMuted,
    fontSize: 11,
  },
  rowVerified: {
    color: colors.success,
    fontSize: 14,
  },
});

export default IntentCard;
