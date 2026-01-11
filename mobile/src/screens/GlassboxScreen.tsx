/**
 * Glassbox Screen
 *
 * The transparency view - see everything happening inside.
 * Agents thinking, deciding, communicating - all visible.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import { useStore } from '../services/store';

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

  if (!glassbox) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Loading glassbox...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>{glassbox.header.title}</Text>
          <Text style={styles.headerPhase}>{glassbox.header.phase_label}</Text>
        </View>
        <View
          style={[
            styles.alignmentRing,
            { borderColor: glassbox.alignment.color },
          ]}
        >
          <Text style={[styles.alignmentValue, { color: glassbox.alignment.color }]}>
            {glassbox.alignment.percentage}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Agents Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Agents</Text>
          {glassbox.agents.length > 0 ? (
            glassbox.agents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} />
            ))
          ) : (
            <Text style={styles.emptyText}>No active agents</Text>
          )}
        </View>

        {/* Overall Alignment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alignment Status</Text>
          <View style={styles.alignmentDisplay}>
            <View style={styles.alignmentCircle}>
              <Text style={[styles.alignmentBig, { color: glassbox.alignment.color }]}>
                {glassbox.alignment.percentage}
              </Text>
              <Text style={styles.alignmentTrend}>
                {glassbox.alignment.trend === 'improving'
                  ? '↑'
                  : glassbox.alignment.trend === 'declining'
                  ? '↓'
                  : '→'}
              </Text>
            </View>
            <Text style={styles.alignmentLabelBig}>{glassbox.alignment.label}</Text>
          </View>
        </View>

        {/* Event Feed */}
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
      </ScrollView>

      {/* Connection Status Footer */}
      <View style={styles.footer}>
        <View
          style={[
            styles.connectionDot,
            { backgroundColor: connected ? '#27ae60' : '#e74c3c' },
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
    backgroundColor: '#16213e',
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
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  headerLeft: {},
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerPhase: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  alignmentRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alignmentValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    padding: 20,
  },
  agentCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  agentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  agentIdentity: {},
  agentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  agentType: {
    fontSize: 12,
    color: '#888',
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
    backgroundColor: '#2a2a4e',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#3498db',
  },
  thoughtLabel: {
    fontSize: 10,
    color: '#888',
    marginBottom: 4,
  },
  thoughtText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  decisionBox: {
    backgroundColor: '#2a2a4e',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#f39c12',
  },
  decisionLabel: {
    fontSize: 10,
    color: '#888',
    marginBottom: 4,
  },
  decisionText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 8,
  },
  confidenceBar: {
    height: 4,
    backgroundColor: '#1a1a2e',
    borderRadius: 2,
    marginBottom: 4,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 2,
  },
  confidenceLabel: {
    fontSize: 10,
    color: '#888',
  },
  alignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alignmentLabel: {
    fontSize: 12,
    color: '#888',
    marginRight: 8,
  },
  alignmentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  alignmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  alignmentDisplay: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
  },
  alignmentCircle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alignmentBig: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  alignmentTrend: {
    fontSize: 24,
    color: '#888',
    marginLeft: 8,
  },
  alignmentLabelBig: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  eventItem: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    marginRight: 12,
  },
  eventContent: {
    flex: 1,
  },
  eventSource: {
    fontSize: 12,
    color: '#3498db',
    fontWeight: '500',
  },
  eventMessage: {
    fontSize: 14,
    color: '#fff',
    marginVertical: 2,
  },
  eventTime: {
    fontSize: 10,
    color: '#666',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#1a1a2e',
    borderTopWidth: 1,
    borderTopColor: '#2a2a4e',
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  footerText: {
    fontSize: 12,
    color: '#888',
  },
});
