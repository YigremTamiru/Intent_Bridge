/**
 * Glassbox Screen
 *
 * The transparency view - see everything happening inside.
 * Agents thinking, deciding, communicating - all visible.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useStore } from '../services/store';
import { AlignmentRing, AlignmentTrend } from '../components/AlignmentRing';
import { AgentAvatar, AgentRow } from '../components/AgentAvatar';
import { IntentGraph, IntentGraphMini } from '../components/IntentGraph';
import { colors, spacing, radius, agentTypes, agentStates } from '../theme';
import { haptics } from '../services/haptics';

// Agent Card Component
function AgentCard({ agent }: { agent: any }) {
  return (
    <View style={styles.agentCard}>
      {/* Header */}
      <View style={styles.agentHeader}>
        <View style={styles.agentIdentity}>
          <Text style={styles.agentName}>{agent.name}</Text>
          <Text style={styles.agentType}>{agent.type_label}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: agent.status.color + '30' },
          ]}
        >
          {agent.status.is_active && (
            <View style={[styles.pulsingDot, { backgroundColor: agent.status.color }]} />
          )}
          <Text style={[styles.statusText, { color: agent.status.color }]}>
            {agent.status.label}
          </Text>
        </View>
      </View>

      {/* Thought Bubble */}
      {agent.thought_bubble.visible && (
        <View style={styles.thoughtBubble}>
          <Text style={styles.thoughtLabel}>Thinking:</Text>
          <Text style={styles.thoughtText}>{agent.thought_bubble.text}</Text>
        </View>
      )}

      {/* Decision Display */}
      {agent.decision_display.visible && (
        <View style={styles.decisionBox}>
          <Text style={styles.decisionLabel}>Decision:</Text>
          <Text style={styles.decisionText}>{agent.decision_display.text}</Text>
          <View style={styles.confidenceBar}>
            <View
              style={[
                styles.confidenceFill,
                {
                  width: agent.decision_display.confidence_bar.width,
                  backgroundColor: agent.decision_display.confidence_bar.color,
                },
              ]}
            />
          </View>
          <Text style={styles.confidenceLabel}>
            Confidence: {(agent.decision_display.confidence * 100).toFixed(0)}%
          </Text>
        </View>
      )}

      {/* Alignment Indicator */}
      <View style={styles.alignmentRow}>
        <Text style={styles.alignmentLabel}>Alignment:</Text>
        <View
          style={[
            styles.alignmentBadge,
            { backgroundColor: agent.alignment_indicator.color + '30' },
          ]}
        >
          <Text
            style={[
              styles.alignmentText,
              { color: agent.alignment_indicator.color },
            ]}
          >
            {(agent.alignment_indicator.score * 100).toFixed(0)}%
          </Text>
        </View>
      </View>
    </View>
  );
}

// Event Item Component
function EventItem({ event }: { event: any }) {
  return (
    <View style={styles.eventItem}>
      <View
        style={[styles.eventDot, { backgroundColor: event.style.color }]}
      />
      <View style={styles.eventContent}>
        <Text style={styles.eventSource}>{event.source}</Text>
        <Text style={styles.eventMessage} numberOfLines={2}>
          {event.message}
        </Text>
        <Text style={styles.eventTime}>{event.time_ago}</Text>
      </View>
    </View>
  );
}

export function GlassboxScreen() {
  const glassbox = useStore((state) => state.glassbox);
  const connected = useStore((state) => state.connected);
  const [selectedTab, setSelectedTab] = useState<'agents' | 'graph' | 'events'>('agents');

  if (!glassbox) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Loading glassbox...</Text>
      </View>
    );
  }

  // Convert backend agents to format for polished components
  const mappedAgents = glassbox.agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
    type: (agent.type?.toLowerCase() as keyof typeof agentTypes) || 'clarifier',
    state: (agent.status?.label?.toLowerCase() as keyof typeof agentStates) || 'idle',
    thought: agent.thought_bubble?.visible ? agent.thought_bubble.text : undefined,
    decision: agent.decision_display?.visible ? agent.decision_display.text : undefined,
    confidence: agent.decision_display?.confidence,
  }));

  // Convert intents to graph nodes (placeholder - would come from backend)
  const graphNodes = glassbox.intents?.map((intent) => ({
    id: intent.id,
    content: intent.content,
    type: 'goal' as const,
    uncertainty: { human: 0.1, machine: 0.2 },
    source: intent.source_badge?.is_human ? 'human' as const : 'machine' as const,
  })) || [];

  const handleTabChange = (tab: 'agents' | 'graph' | 'events') => {
    haptics.selection();
    setSelectedTab(tab);
  };

  return (
    <View style={styles.container}>
      {/* Header with Alignment Ring */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>{glassbox.header.title}</Text>
          <Text style={styles.headerPhase}>{glassbox.header.phase_label}</Text>
        </View>
        <View style={styles.headerRight}>
          <AlignmentRing
            score={glassbox.alignment.score}
            size={60}
            strokeWidth={4}
            showLabel={false}
            showPercentage={true}
          />
          <AlignmentTrend
            trend={glassbox.alignment.trend as 'improving' | 'stable' | 'declining'}
            size={14}
          />
        </View>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {(['agents', 'graph', 'events'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, selectedTab === tab && styles.tabActive]}
            onPress={() => handleTabChange(tab)}
          >
            <Text style={[styles.tabText, selectedTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content}>
        {/* Agents Tab */}
        {selectedTab === 'agents' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active Agents</Text>
            {mappedAgents.length > 0 ? (
              mappedAgents.map((agent) => (
                <AgentRow key={agent.id} agent={agent} />
              ))
            ) : (
              <Text style={styles.emptyText}>No active agents</Text>
            )}

            {/* Alignment Status */}
            <View style={styles.alignmentSection}>
              <Text style={styles.sectionTitle}>Alignment Status</Text>
              <View style={styles.alignmentDisplay}>
                <AlignmentRing
                  score={glassbox.alignment.score}
                  size={120}
                  strokeWidth={8}
                  showLabel={true}
                  showPercentage={true}
                />
              </View>
            </View>
          </View>
        )}

        {/* Graph Tab */}
        {selectedTab === 'graph' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Intent Graph</Text>
            <IntentGraph
              nodes={graphNodes}
              edges={[]}
            />
            <View style={styles.graphMiniContainer}>
              <IntentGraphMini
                nodeCount={graphNodes.length}
                edgeCount={0}
                alignmentScore={glassbox.alignment.score}
              />
            </View>
          </View>
        )}

        {/* Events Tab */}
        {selectedTab === 'events' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Event Feed</Text>
            {glassbox.events.length > 0 ? (
              glassbox.events.slice(0, 20).map((event) => (
                <EventItem key={event.id} event={event} />
              ))
            ) : (
              <Text style={styles.emptyText}>No events yet</Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Connection Status Footer */}
      <View style={styles.footer}>
        <View
          style={[
            styles.connectionDot,
            { backgroundColor: connected ? colors.success : colors.error },
          ]}
        />
        <Text style={styles.footerText}>
          {connected ? 'Live' : 'Disconnected'} • {glassbox.meta.total_events} events
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {},
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  headerPhase: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundCard,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.primary,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.lg,
  },
  alignmentSection: {
    marginTop: spacing.xl,
  },
  alignmentDisplay: {
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.lg,
  },
  graphMiniContainer: {
    marginTop: spacing.md,
  },
  agentCard: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  agentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  agentIdentity: {},
  agentName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  agentType: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  thoughtBubble: {
    backgroundColor: colors.backgroundLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.info,
  },
  thoughtLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  thoughtText: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  decisionBox: {
    backgroundColor: colors.backgroundLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
  },
  decisionLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  decisionText: {
    color: colors.textPrimary,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  confidenceBar: {
    height: 4,
    backgroundColor: colors.backgroundCard,
    borderRadius: 2,
    marginBottom: 4,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 2,
  },
  confidenceLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  alignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alignmentLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  alignmentBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  alignmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  eventItem: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    marginRight: spacing.md,
  },
  eventContent: {
    flex: 1,
  },
  eventSource: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  eventMessage: {
    fontSize: 14,
    color: colors.textPrimary,
    marginVertical: 2,
  },
  eventTime: {
    fontSize: 10,
    color: colors.textMuted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.backgroundCard,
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
    fontSize: 12,
    color: colors.textSecondary,
  },
});
