/**
 * Session Screen
 *
 * The main co-evolution interface.
 * Human interacts with the system to clarify and evolve intent.
 *
 * UI Philosophy: Transparency, real-time feedback, structural visualization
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
  Pressable,
  Platform,
} from 'react-native';
import { useStore } from '../services/store';
import { api } from '../services/api';
import { IntentGraph } from '../components/IntentGraph';
import { AgentCard, AgentRow } from '../components/AgentCard';
import { IntentCard } from '../components/IntentCard';
import { EventStreamMini } from '../components/EventStream';
import { colors, spacing, radius } from '../theme';

// Hover-enabled button for web
const HoverButton = ({
  style,
  hoverStyle,
  children,
  onPress,
  disabled
}: any) => {
  const [isHovered, setIsHovered] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View
        style={[
          style,
          isHovered && hoverStyle,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

// Animated progress bar
const AnimatedProgressBar = ({
  value,
  color,
  label
}: {
  value: number;
  color: string;
  label: string;
}) => {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: value,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [value]);

  const width = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.progressBarContainer}>
      <Text style={styles.progressLabel}>{label}</Text>
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            { width, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={styles.progressValue}>{Math.round(value * 100)}%</Text>
    </View>
  );
};

// Phase indicator with animation
const PhaseIndicator = ({ phase, alignment }: { phase: string; alignment: any }) => {
  const phases = ['capture', 'clarification', 'refinement', 'verification', 'completion'];
  const currentIndex = phases.indexOf(phase.toLowerCase()) || 0;

  return (
    <View style={styles.phaseContainer}>
      <View style={styles.phaseSteps}>
        {phases.map((p, index) => (
          <View key={p} style={styles.phaseStep}>
            <View
              style={[
                styles.phaseDot,
                index <= currentIndex && styles.phaseDotActive,
                index === currentIndex && styles.phaseDotCurrent,
              ]}
            />
            {index < phases.length - 1 && (
              <View
                style={[
                  styles.phaseLine,
                  index < currentIndex && styles.phaseLineActive,
                ]}
              />
            )}
          </View>
        ))}
      </View>
      <Text style={styles.phaseText}>{phase || 'Ready'}</Text>
    </View>
  );
};

export function SessionScreen({ navigation }: any) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const glassbox = useStore((state) => state.glassbox);
  const pendingValidations = useStore((state) => state.pendingValidations);
  const sessionId = useStore((state) => state.sessionId);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleClarify = async () => {
    if (!message.trim()) return;

    setLoading(true);
    try {
      await api.clarify(message);
      setMessage('');
    } catch (err) {
      console.error('Clarification failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async (nodeId: string, isValid: boolean) => {
    try {
      await api.validate(nodeId, isValid);
    } catch (err) {
      console.error('Validation failed:', err);
    }
  };

  const handleSynthesize = async () => {
    setLoading(true);
    try {
      await api.synthesize();
    } catch (err) {
      console.error('Synthesis failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Transform intents for graph display
  const graphNodes = (glassbox?.intents || []).map((intent: any) => ({
    id: intent.id,
    content: intent.content || 'Intent',
    type: (intent.type_badge?.text?.toLowerCase() || 'goal') as any,
    uncertainty: {
      human: parseFloat(intent.uncertainty_bars?.human?.width || '30') / 100,
      machine: parseFloat(intent.uncertainty_bars?.machine?.width || '50') / 100,
    },
    source: intent.source_badge?.is_human ? 'human' : 'machine' as any,
  }));

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Phase Bar */}
      <View style={styles.phaseBar}>
        <PhaseIndicator
          phase={glassbox?.header?.phase_label || 'Ready'}
          alignment={glassbox?.alignment}
        />
        <View style={styles.alignmentBadge}>
          <View
            style={[
              styles.alignmentDot,
              { backgroundColor: glassbox?.alignment?.color || '#27ae60' },
            ]}
          />
          <Text
            style={[
              styles.alignmentText,
              { color: glassbox?.alignment?.color || '#27ae60' },
            ]}
          >
            {glassbox?.alignment?.percentage || '100%'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Active Agents Section */}
        {glassbox?.agents && glassbox.agents.length > 0 && (
          <View style={styles.agentsSection}>
            <View style={styles.agentsSectionHeader}>
              <Text style={styles.agentsSectionTitle}>Agents Working</Text>
              <View style={styles.agentCount}>
                <Text style={styles.agentCountText}>
                  {glassbox.agents.filter((a: any) => a.status?.is_active).length} active
                </Text>
              </View>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.agentsScrollContent}
            >
              {glassbox.agents.map((agent: any) => (
                <View key={agent.id} style={styles.agentCardWrapper}>
                  <AgentCard
                    id={agent.id}
                    name={agent.name}
                    type={agent.type_label || agent.type}
                    status={agent.status}
                    thought_bubble={agent.thought_bubble}
                    decision_display={agent.decision_display}
                    alignment_indicator={agent.alignment_indicator}
                    compact={true}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Recent Activity Preview */}
        {glassbox?.events && glassbox.events.length > 0 && (
          <View style={styles.activityPreview}>
            <Text style={styles.activityTitle}>Recent Activity</Text>
            <EventStreamMini events={glassbox.events.slice(0, 3)} maxItems={3} />
          </View>
        )}

        {/* Current Intent Display */}
        {glassbox?.intents && glassbox.intents.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Intent Understanding</Text>
              <HoverButton
                style={styles.toggleButton}
                hoverStyle={styles.toggleButtonHover}
                onPress={() => setShowGraph(!showGraph)}
              >
                <Text style={styles.toggleButtonText}>
                  {showGraph ? 'List View' : 'Graph View'}
                </Text>
              </HoverButton>
            </View>

            {showGraph ? (
              <IntentGraph
                nodes={graphNodes}
                edges={[]}
                onNodePress={(id) => console.log('Node pressed:', id)}
              />
            ) : (
              glassbox.intents.map((intent: any) => (
                <Animated.View key={intent.id} style={styles.intentCard}>
                  <View style={styles.intentHeader}>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: (intent.type_badge?.color || '#3498db') + '30' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typeBadgeText,
                          { color: intent.type_badge?.color || '#3498db' },
                        ]}
                      >
                        {intent.type_badge?.text || 'GOAL'}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.sourceBadge,
                        {
                          backgroundColor: intent.source_badge?.is_human
                            ? '#27ae6030'
                            : '#9b59b630',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sourceBadgeText,
                          { color: intent.source_badge?.is_human ? '#27ae60' : '#9b59b6' },
                        ]}
                      >
                        {intent.source_badge?.text || 'human'}
                      </Text>
                    </View>
                  </View>

                  {/* Intent Content - now properly displayed */}
                  <Text style={styles.intentContent}>
                    {intent.content || 'No content available'}
                  </Text>

                  {/* Animated Uncertainty Bars */}
                  <View style={styles.uncertaintySection}>
                    <AnimatedProgressBar
                      value={parseFloat(intent.uncertainty_bars?.human?.width || '30') / 100}
                      color="#3498db"
                      label="Human Clarity"
                    />
                    <AnimatedProgressBar
                      value={parseFloat(intent.uncertainty_bars?.machine?.width || '50') / 100}
                      color="#9b59b6"
                      label="Machine Understanding"
                    />
                  </View>
                </Animated.View>
              ))
            )}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>🎯</Text>
            <Text style={styles.emptyStateTitle}>No Intents Yet</Text>
            <Text style={styles.emptyStateText}>
              Start by expressing your intent below. The system will help clarify and evolve it with you.
            </Text>
          </View>
        )}

        {/* Pending Validations */}
        {pendingValidations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Machine Inferences</Text>
            <Text style={styles.sectionDescription}>
              Review and validate what the machine understood
            </Text>

            {pendingValidations.map((validation: any) => (
              <View key={validation.id} style={styles.validationCard}>
                <View style={styles.validationHeader}>
                  <View style={styles.inferenceIcon}>
                    <Text style={styles.inferenceIconText}>💡</Text>
                  </View>
                  <Text style={styles.validationLabel}>Inference</Text>
                </View>
                <Text style={styles.validationText}>
                  {validation.inference || validation.item || 'No inference text'}
                </Text>
                <View style={styles.confidenceBar}>
                  <Text style={styles.confidenceLabel}>
                    Confidence: {((validation.confidence || 0.5) * 100).toFixed(0)}%
                  </Text>
                  <View style={styles.confidenceTrack}>
                    <View
                      style={[
                        styles.confidenceFill,
                        { width: `${(validation.confidence || 0.5) * 100}%` },
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.validationButtons}>
                  <HoverButton
                    style={[styles.validationButton, styles.approveButton]}
                    hoverStyle={styles.approveButtonHover}
                    onPress={() => handleValidate(validation.node_id, true)}
                  >
                    <Text style={styles.buttonText}>✓ Approve</Text>
                  </HoverButton>
                  <HoverButton
                    style={[styles.validationButton, styles.rejectButton]}
                    hoverStyle={styles.rejectButtonHover}
                    onPress={() => handleValidate(validation.node_id, false)}
                  >
                    <Text style={styles.buttonText}>✗ Reject</Text>
                  </HoverButton>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsSection}>
          <HoverButton
            style={styles.actionButton}
            hoverStyle={styles.actionButtonHover}
            onPress={() => navigation.navigate('Glassbox')}
          >
            <Text style={styles.actionIcon}>👁️</Text>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionButtonText}>View Glassbox</Text>
              <Text style={styles.actionSubtext}>See all agent activity</Text>
            </View>
          </HoverButton>

          <HoverButton
            style={[styles.actionButton, styles.synthesizeButton]}
            hoverStyle={styles.synthesizeButtonHover}
            onPress={handleSynthesize}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.actionIcon}>⚡</Text>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionButtonText}>Synthesize Intent</Text>
                  <Text style={styles.actionSubtext}>Create unified understanding</Text>
                </View>
              </>
            )}
          </HoverButton>
        </View>
      </ScrollView>

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Clarify or add to your intent..."
          placeholderTextColor="#666"
          value={message}
          onChangeText={setMessage}
          onSubmitEditing={handleClarify}
          multiline
        />
        <HoverButton
          style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
          hoverStyle={styles.sendButtonHover}
          onPress={handleClarify}
          disabled={!message.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.sendButtonText}>Send</Text>
          )}
        </HoverButton>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#16213e',
  },
  phaseBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  phaseContainer: {
    flex: 1,
  },
  phaseSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  phaseStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phaseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2a2a4e',
  },
  phaseDotActive: {
    backgroundColor: '#3498db',
  },
  phaseDotCurrent: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  phaseLine: {
    width: 20,
    height: 2,
    backgroundColor: '#2a2a4e',
    marginHorizontal: 4,
  },
  phaseLineActive: {
    backgroundColor: '#3498db',
  },
  phaseText: {
    fontSize: 12,
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  alignmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a4e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  alignmentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  alignmentText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  sectionDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#2a2a4e',
    borderRadius: 6,
  },
  toggleButtonHover: {
    backgroundColor: '#3a3a5e',
  },
  toggleButtonText: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '500',
  },
  intentCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#3498db',
  },
  intentHeader: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sourceBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  sourceBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  intentContent: {
    fontSize: 15,
    color: '#fff',
    lineHeight: 22,
    marginBottom: 16,
  },
  uncertaintySection: {
    gap: 8,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressLabel: {
    fontSize: 11,
    color: '#888',
    width: 100,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: '#2a2a4e',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressValue: {
    fontSize: 11,
    color: '#fff',
    width: 40,
    textAlign: 'right',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
  },
  validationCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#f39c12',
  },
  validationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  inferenceIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f39c1220',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  inferenceIconText: {
    fontSize: 14,
  },
  validationLabel: {
    fontSize: 12,
    color: '#f39c12',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  validationText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 12,
    lineHeight: 20,
  },
  confidenceBar: {
    marginBottom: 16,
  },
  confidenceLabel: {
    fontSize: 11,
    color: '#888',
    marginBottom: 4,
  },
  confidenceTrack: {
    height: 4,
    backgroundColor: '#2a2a4e',
    borderRadius: 2,
    overflow: 'hidden',
  },
  confidenceFill: {
    height: '100%',
    backgroundColor: '#f39c12',
    borderRadius: 2,
  },
  validationButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  validationButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#27ae60',
  },
  approveButtonHover: {
    backgroundColor: '#2ecc71',
  },
  rejectButton: {
    backgroundColor: '#c0392b',
  },
  rejectButtonHover: {
    backgroundColor: '#e74c3c',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  actionsSection: {
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498db',
    borderRadius: 12,
    padding: 16,
  },
  actionButtonHover: {
    backgroundColor: '#2980b9',
    transform: [{ translateY: -2 }],
  },
  synthesizeButton: {
    backgroundColor: '#27ae60',
  },
  synthesizeButtonHover: {
    backgroundColor: '#229954',
    transform: [{ translateY: -2 }],
  },
  actionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionSubtext: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  inputBar: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#1a1a2e',
    borderTopWidth: 1,
    borderTopColor: '#2a2a4e',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#16213e',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#2a2a4e',
  },
  sendButton: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonHover: {
    backgroundColor: '#2980b9',
  },
  sendButtonDisabled: {
    backgroundColor: '#2a4a6a',
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  // Agent Section Styles
  agentsSection: {
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
    marginBottom: spacing.sm,
  },
  agentsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  agentsSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  agentCount: {
    backgroundColor: colors.primary + '30',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  agentCountText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '500',
  },
  agentsScrollContent: {
    paddingRight: spacing.md,
    gap: spacing.sm,
  },
  agentCardWrapper: {
    width: 280,
  },
  // Activity Preview Styles
  activityPreview: {
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    marginHorizontal: spacing.md,
  },
  activityTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
});
