/**
 * Animated Agent Avatar
 *
 * Shows agent identity and current state with animations.
 * Each agent has a unique color and icon that animates
 * based on their current activity.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { Icon, IconName } from './Icons';
import { colors, agentStates, agentTypes, shadows } from '../theme';

interface AgentAvatarProps {
  agentId: string;
  agentType: keyof typeof agentTypes;
  state: keyof typeof agentStates;
  size?: 'small' | 'medium' | 'large';
  showLabel?: boolean;
  showThought?: boolean;
  thought?: string;
}

const sizes = {
  small: { container: 40, icon: 20, font: 10 },
  medium: { container: 56, icon: 28, font: 12 },
  large: { container: 72, icon: 36, font: 14 },
};

export const AgentAvatar: React.FC<AgentAvatarProps> = ({
  agentId,
  agentType,
  state,
  size = 'medium',
  showLabel = true,
  showThought = false,
  thought,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const stateConfig = agentStates[state];
  const typeConfig = agentTypes[agentType];
  const sizeConfig = sizes[size];

  // Animation effects based on state
  useEffect(() => {
    if (!stateConfig.animated) {
      // Reset animations
      pulseAnim.setValue(1);
      spinAnim.setValue(0);
      bounceAnim.setValue(0);
      shakeAnim.setValue(0);
      return;
    }

    let animation: Animated.CompositeAnimation;

    switch (stateConfig.animation) {
      case 'pulse':
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.15,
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
        );
        break;

      case 'spin':
        animation = Animated.loop(
          Animated.timing(spinAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        );
        break;

      case 'bounce':
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(bounceAnim, {
              toValue: -8,
              duration: 400,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(bounceAnim, {
              toValue: 0,
              duration: 400,
              easing: Easing.in(Easing.bounce),
              useNativeDriver: true,
            }),
          ])
        );
        break;

      case 'shake':
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(shakeAnim, {
              toValue: 5,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(shakeAnim, {
              toValue: -5,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(shakeAnim, {
              toValue: 0,
              duration: 100,
              useNativeDriver: true,
            }),
          ])
        );
        break;
    }

    if (animation) {
      animation.start();
      return () => animation.stop();
    }
  }, [state, stateConfig]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getIconName = (): IconName => {
    // Use state icon if available, otherwise use type icon
    return (stateConfig.icon as IconName) || (typeConfig.icon as IconName) || 'brain';
  };

  return (
    <View style={styles.wrapper}>
      {/* Main Avatar Circle */}
      <Animated.View
        style={[
          styles.container,
          {
            width: sizeConfig.container,
            height: sizeConfig.container,
            borderRadius: sizeConfig.container / 2,
            backgroundColor: typeConfig.color + '20',
            borderColor: stateConfig.color,
            transform: [
              { scale: pulseAnim },
              { rotate: spin },
              { translateY: bounceAnim },
              { translateX: shakeAnim },
            ],
          },
          stateConfig.animated && shadows.glow(stateConfig.color),
        ]}
      >
        <Icon
          name={getIconName()}
          size={sizeConfig.icon}
          color={stateConfig.color}
        />
      </Animated.View>

      {/* State Indicator Dot */}
      <View
        style={[
          styles.stateDot,
          {
            backgroundColor: stateConfig.color,
            width: sizeConfig.container / 4,
            height: sizeConfig.container / 4,
            borderRadius: sizeConfig.container / 8,
            right: 0,
            bottom: 0,
          },
        ]}
      />

      {/* Label */}
      {showLabel && (
        <Text
          style={[
            styles.label,
            { fontSize: sizeConfig.font, color: colors.textSecondary },
          ]}
          numberOfLines={1}
        >
          {typeConfig.label}
        </Text>
      )}

      {/* Thought Bubble */}
      {showThought && thought && (
        <View style={styles.thoughtBubble}>
          <Text style={styles.thoughtText} numberOfLines={2}>
            {thought}
          </Text>
          <View style={styles.thoughtTail} />
        </View>
      )}
    </View>
  );
};

// Compact Agent Row for lists
export const AgentRow: React.FC<{
  agent: {
    id: string;
    name: string;
    type: keyof typeof agentTypes;
    state: keyof typeof agentStates;
    thought?: string;
    decision?: string;
    confidence?: number;
  };
  onPress?: () => void;
}> = ({ agent, onPress }) => {
  const stateConfig = agentStates[agent.state];
  const typeConfig = agentTypes[agent.type];

  return (
    <View style={styles.row}>
      <AgentAvatar
        agentId={agent.id}
        agentType={agent.type}
        state={agent.state}
        size="small"
        showLabel={false}
      />
      <View style={styles.rowContent}>
        <View style={styles.rowHeader}>
          <Text style={styles.rowName}>{agent.name}</Text>
          <View
            style={[
              styles.rowStateBadge,
              { backgroundColor: stateConfig.color + '30' },
            ]}
          >
            <Text style={[styles.rowStateText, { color: stateConfig.color }]}>
              {stateConfig.label}
            </Text>
          </View>
        </View>
        {agent.thought && (
          <Text style={styles.rowThought} numberOfLines={1}>
            {agent.thought}
          </Text>
        )}
        {agent.decision && (
          <View style={styles.rowDecision}>
            <Text style={styles.rowDecisionText} numberOfLines={1}>
              → {agent.decision}
            </Text>
            {agent.confidence !== undefined && (
              <Text style={styles.rowConfidence}>
                {(agent.confidence * 100).toFixed(0)}%
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  stateDot: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.background,
  },
  label: {
    marginTop: 4,
    textAlign: 'center',
  },
  thoughtBubble: {
    position: 'absolute',
    top: -50,
    left: '50%',
    transform: [{ translateX: -75 }],
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    padding: 8,
    width: 150,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thoughtText: {
    color: colors.textPrimary,
    fontSize: 11,
    lineHeight: 14,
  },
  thoughtTail: {
    position: 'absolute',
    bottom: -6,
    left: '50%',
    marginLeft: -6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.backgroundLight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.backgroundCard,
    borderRadius: 8,
    marginBottom: 8,
  },
  rowContent: {
    flex: 1,
    marginLeft: 12,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  rowStateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rowStateText: {
    fontSize: 10,
    fontWeight: '500',
  },
  rowThought: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  rowDecision: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  rowDecisionText: {
    color: colors.warning,
    fontSize: 12,
    flex: 1,
  },
  rowConfidence: {
    color: colors.textMuted,
    fontSize: 10,
  },
});

export default AgentAvatar;
