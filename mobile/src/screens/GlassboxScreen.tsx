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
import { AgentCard, AgentRow } from '../components/AgentCard';
import { IntentGraph, IntentGraphMini } from '../components/IntentGraph';
import { EventStream } from '../components/EventStream';
import { colors, spacing, radius, agentTypes, agentStates } from '../theme';
import { haptics } from '../services/haptics';

// Legacy Agent Card Component (now using imported AgentCard from components)

// Event Item Component (now using imported EventStream from components)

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

  // Use backend agents directly - they already have the right structure for AgentCard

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
            {glassbox.agents.length > 0 ? (
              glassbox.agents.map((agent: any) => (
                <AgentCard
                  key={agent.id}
                  id={agent.id}
                  name={agent.name}
                  type={agent.type_label || agent.type}
                  status={agent.status}
                  thought_bubble={agent.thought_bubble}
                  decision_display={agent.decision_display}
                  alignment_indicator={agent.alignment_indicator}
                />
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
          <View style={styles.eventsSection}>
            <EventStream
              events={glassbox.events}
              maxItems={30}
              showFilter={true}
              compact={false}
            />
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
  eventsSection: {
    flex: 1,
    minHeight: 400,
    padding: spacing.sm,
  },
  // Legacy styles removed - now using imported AgentCard and EventStream components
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
