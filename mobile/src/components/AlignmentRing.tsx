/**
 * Alignment Ring
 *
 * A circular indicator showing alignment status.
 * Animates smoothly as alignment changes.
 * The visual heartbeat of the system.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { colors, shadows } from '../theme';

interface AlignmentRingProps {
  score: number; // 0-1
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  showPercentage?: boolean;
  animated?: boolean;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const AlignmentRing: React.FC<AlignmentRingProps> = ({
  score,
  size = 100,
  strokeWidth = 8,
  showLabel = true,
  showPercentage = true,
  animated = true,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Get color based on score
  const getColor = (s: number) => {
    if (s >= 0.8) return colors.aligned;
    if (s >= 0.5) return colors.drifting;
    return colors.misaligned;
  };

  const getLabel = (s: number) => {
    if (s >= 0.9) return 'Strongly Aligned';
    if (s >= 0.7) return 'Aligned';
    if (s >= 0.5) return 'Drifting';
    if (s >= 0.3) return 'Misaligned';
    return 'Critical';
  };

  const color = getColor(score);

  // Animate to new score
  useEffect(() => {
    if (animated) {
      Animated.timing(animatedValue, {
        toValue: score,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // Can't use native driver for SVG
      }).start();
    } else {
      animatedValue.setValue(score);
    }
  }, [score]);

  // Pulse animation for low alignment
  useEffect(() => {
    if (score < 0.5) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseValue, {
            toValue: 1.05,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseValue, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [score]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        { width: size, height: size },
        { transform: [{ scale: pulseValue }] },
        score < 0.5 && shadows.glow(color),
      ]}
    >
      <Svg width={size} height={size}>
        {/* Background circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {/* Center content */}
      <View style={styles.center}>
        {showPercentage && (
          <Text style={[styles.percentage, { color }]}>
            {Math.round(score * 100)}%
          </Text>
        )}
        {showLabel && (
          <Text style={styles.label}>{getLabel(score)}</Text>
        )}
      </View>
    </Animated.View>
  );
};

// Compact version for lists
export const AlignmentBadge: React.FC<{
  score: number;
  size?: 'small' | 'medium';
}> = ({ score, size = 'small' }) => {
  const getColor = (s: number) => {
    if (s >= 0.8) return colors.aligned;
    if (s >= 0.5) return colors.drifting;
    return colors.misaligned;
  };

  const color = getColor(score);
  const isSmall = size === 'small';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: color + '30' },
        isSmall ? styles.badgeSmall : styles.badgeMedium,
      ]}
    >
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }, isSmall && styles.badgeTextSmall]}>
        {Math.round(score * 100)}%
      </Text>
    </View>
  );
};

// Trend indicator
export const AlignmentTrend: React.FC<{
  trend: 'improving' | 'stable' | 'declining';
  size?: number;
}> = ({ trend, size = 16 }) => {
  const getTrendColor = () => {
    switch (trend) {
      case 'improving':
        return colors.success;
      case 'declining':
        return colors.error;
      default:
        return colors.textMuted;
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'improving':
        return '↑';
      case 'declining':
        return '↓';
      default:
        return '→';
    }
  };

  return (
    <View style={styles.trend}>
      <Text style={[styles.trendIcon, { color: getTrendColor(), fontSize: size }]}>
        {getTrendIcon()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentage: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  label: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeMedium: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  badgeText: {
    fontWeight: '600',
    fontSize: 12,
  },
  badgeTextSmall: {
    fontSize: 10,
  },
  trend: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  trendIcon: {
    fontWeight: 'bold',
  },
});

export default AlignmentRing;
