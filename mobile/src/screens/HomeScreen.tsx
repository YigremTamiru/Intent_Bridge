/**
 * Home Screen
 *
 * Main entry point with glass-morphism design and animated elements.
 * The gateway to human-machine co-evolution.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../services/store';
import { api } from '../services/api';
import { colors, spacing, radius, shadows } from '../theme';
import { haptics } from '../services/haptics';

// Animated Logo Component with breathing effect
const AnimatedLogo: React.FC = () => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Breathing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.logoContainer,
        {
          transform: [{ scale: scaleAnim }],
          shadowOpacity: glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.3, 0.8],
          }),
        },
      ]}
    >
      <View style={styles.logoInner}>
        <Text style={styles.logoText}>IB</Text>
      </View>
      <Animated.View
        style={[
          styles.logoRing,
          {
            opacity: glowAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.3, 0.7],
            }),
          },
        ]}
      />
    </Animated.View>
  );
};

// Animated Button Component
const GradientButton: React.FC<{
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}> = ({ onPress, disabled, loading, children }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    haptics.light();
    Animated.spring(scaleAnim, {
      toValue: 0.96,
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

  const handlePress = () => {
    haptics.medium();
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <LinearGradient
          colors={disabled ? ['#2a4a6a', '#1a3a5a'] : ['#3498db', '#2980b9', '#1a6aa8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientButton, disabled && styles.buttonDisabled]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            children
          )}
        </LinearGradient>
      </Animated.View>
    </TouchableOpacity>
  );
};

// Quick Action Card with animation
const ActionCard: React.FC<{
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
  color?: string;
}> = ({ icon, title, description, onPress, color = colors.primary }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    haptics.selection();
    Animated.spring(scaleAnim, {
      toValue: 0.97,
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

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.actionCard,
          { transform: [{ scale: scaleAnim }], borderLeftColor: color },
        ]}
      >
        <View style={[styles.actionIconContainer, { backgroundColor: color + '20' }]}>
          <Text style={styles.actionIcon}>{icon}</Text>
        </View>
        <View style={styles.actionContent}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.actionDescription}>{description}</Text>
        </View>
        <Text style={[styles.actionArrow, { color }]}>→</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

export function HomeScreen({ navigation }: any) {
  const [intent, setIntent] = useState('');
  const [loading, setLoading] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  const connected = useStore((state) => state.connected);
  const setSessionId = useStore((state) => state.setSessionId);

  const inputBorderAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(inputBorderAnim, {
      toValue: inputFocused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [inputFocused]);

  const handleStartSession = async () => {
    if (!intent.trim()) return;

    Keyboard.dismiss();
    haptics.success();
    setLoading(true);

    try {
      const result = await api.createSession(intent);
      setSessionId(result.session_id);
      navigation.navigate('Session');
    } catch (err) {
      haptics.error();
      console.error('Failed to create session:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled"
    >
      {/* Connection Status */}
      <View style={styles.statusBar}>
        <View style={styles.statusLeft}>
          <Animated.View
            style={[
              styles.statusDot,
              { backgroundColor: connected ? colors.success : colors.error },
            ]}
          />
          <Text style={styles.statusText}>
            {connected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => {
            haptics.selection();
            navigation.navigate('Settings');
          }}
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Hero Section with Animated Logo */}
      <View style={styles.hero}>
        <AnimatedLogo />
        <View style={styles.titleContainer}>
          <Text style={styles.title}>INTENT BRIDGE</Text>
          <View style={styles.titleUnderline} />
        </View>
        <Text style={styles.subtitle}>
          Human-Machine Co-Evolution
        </Text>
      </View>

      {/* Glass Input Card */}
      <View style={styles.inputSection}>
        <View style={styles.glassCard}>
          <View style={styles.glassCardInner}>
            <Text style={styles.inputLabel}>What do you want to build?</Text>
            <Text style={styles.inputHint}>
              Express your intent. We'll evolve it together.
            </Text>

            <Animated.View
              style={[
                styles.inputContainer,
                {
                  borderColor: inputBorderAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [colors.border, colors.primary],
                  }),
                },
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Build a REST API for user management..."
                placeholderTextColor={colors.textMuted}
                value={intent}
                onChangeText={setIntent}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                multiline
                numberOfLines={4}
              />
            </Animated.View>

            <GradientButton
              onPress={handleStartSession}
              disabled={!intent.trim()}
              loading={loading}
            >
              <View style={styles.buttonContent}>
                <Text style={styles.buttonText}>Begin Co-Evolution</Text>
                <Text style={styles.buttonIcon}>→</Text>
              </View>
            </GradientButton>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsSection}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <ActionCard
          icon="👁"
          title="View Glassbox"
          description="See all agent activity in real-time"
          onPress={() => navigation.navigate('Glassbox')}
          color={colors.accent}
        />

        <ActionCard
          icon="📊"
          title="System Status"
          description="Monitor nerve system health"
          onPress={() => navigation.navigate('Glassbox')}
          color={colors.success}
        />
      </View>

      {/* Philosophy Card */}
      <View style={styles.philosophySection}>
        <LinearGradient
          colors={['rgba(52, 152, 219, 0.1)', 'rgba(26, 26, 46, 0.9)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.philosophyCard}
        >
          <Text style={styles.philosophyQuote}>"</Text>
          <Text style={styles.philosophyText}>
            A shared representational layer where human intent can be expressed,
            examined, and evolved by both human and machine before becoming
            implementation.
          </Text>
          <Text style={styles.philosophyHighlight}>
            The missing layer for the agentic era.
          </Text>
        </LinearGradient>
      </View>

      {/* Footer spacing */}
      <View style={styles.footer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingBottom: spacing.xl,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.backgroundCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  statusText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  settingsButton: {
    padding: spacing.xs,
  },
  settingsIcon: {
    fontSize: 18,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  logoContainer: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 20,
    elevation: 10,
  },
  logoInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.backgroundCard,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    letterSpacing: 2,
  },
  logoRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textPrimary,
    letterSpacing: 4,
  },
  titleUnderline: {
    width: 60,
    height: 3,
    backgroundColor: colors.primary,
    borderRadius: 2,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  inputSection: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  glassCard: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.backgroundCard,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.lg,
  },
  glassCardInner: {
    padding: spacing.lg,
  },
  inputLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  inputHint: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  inputContainer: {
    borderRadius: radius.md,
    borderWidth: 2,
    backgroundColor: colors.background,
    marginBottom: spacing.md,
  },
  input: {
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  gradientButton: {
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  buttonIcon: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  actionsSection: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  actionCard: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    alignItems: 'center',
    borderLeftWidth: 3,
    ...shadows.sm,
  },
  actionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 12,
    color: colors.textMuted,
  },
  actionArrow: {
    fontSize: 18,
    fontWeight: '600',
  },
  philosophySection: {
    paddingHorizontal: spacing.md,
  },
  philosophyCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  philosophyQuote: {
    fontSize: 48,
    color: colors.primary,
    opacity: 0.3,
    lineHeight: 48,
    marginBottom: -spacing.md,
  },
  philosophyText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  philosophyHighlight: {
    fontSize: 14,
    color: colors.primary,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  footer: {
    height: spacing.xl,
  },
});
