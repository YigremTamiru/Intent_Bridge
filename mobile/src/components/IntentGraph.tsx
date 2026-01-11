/**
 * Intent Graph Visualization
 *
 * Visual representation of intent structure as a node-edge graph.
 * Shows relationships between goals, constraints, and context.
 * The human can see how intent connects and transforms.
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import Svg, { Circle, Line, G, Text as SvgText, Path, Defs, Marker } from 'react-native-svg';
import { colors, intentTypes, radius, spacing } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRAPH_WIDTH = SCREEN_WIDTH - 32;
const GRAPH_HEIGHT = 300;

interface IntentNode {
  id: string;
  content: string;
  type: 'goal' | 'constraint' | 'context' | 'value';
  uncertainty: {
    human: number;
    machine: number;
  };
  source: 'human' | 'machine' | 'co-evolved';
}

interface IntentEdge {
  from: string;
  to: string;
  relation: 'requires' | 'conflicts' | 'supports' | 'derives' | 'refines';
}

interface IntentGraphProps {
  nodes: IntentNode[];
  edges: IntentEdge[];
  highlightNodeId?: string;
  onNodePress?: (nodeId: string) => void;
}

// Layout algorithm - simple force-directed positioning
function layoutNodes(nodes: IntentNode[], edges: IntentEdge[]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();

  if (nodes.length === 0) return positions;

  const centerX = GRAPH_WIDTH / 2;
  const centerY = GRAPH_HEIGHT / 2;
  const nodeRadius = Math.min(100, (GRAPH_WIDTH - 100) / Math.max(nodes.length, 1));

  // Position nodes in a circle, grouped by type
  const typeOrder = ['goal', 'constraint', 'context', 'value'];
  const sortedNodes = [...nodes].sort((a, b) =>
    typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type)
  );

  sortedNodes.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / nodes.length - Math.PI / 2;
    const x = centerX + nodeRadius * Math.cos(angle);
    const y = centerY + nodeRadius * Math.sin(angle);
    positions.set(node.id, { x, y });
  });

  return positions;
}

// Edge relation colors
const relationColors: Record<string, string> = {
  requires: colors.primary,
  conflicts: colors.error,
  supports: colors.success,
  derives: colors.accent,
  refines: colors.warning,
};

// Node component
const GraphNode: React.FC<{
  node: IntentNode;
  position: { x: number; y: number };
  isHighlighted: boolean;
}> = ({ node, position, isHighlighted }) => {
  const typeConfig = intentTypes[node.type];
  const nodeSize = 24;
  const opacity = 1 - (node.uncertainty.human + node.uncertainty.machine) / 4;

  return (
    <G>
      {/* Glow effect for highlighted */}
      {isHighlighted && (
        <Circle
          cx={position.x}
          cy={position.y}
          r={nodeSize + 8}
          fill={typeConfig.color}
          opacity={0.3}
        />
      )}

      {/* Main node circle */}
      <Circle
        cx={position.x}
        cy={position.y}
        r={nodeSize}
        fill={typeConfig.color}
        opacity={opacity}
        stroke={isHighlighted ? colors.textPrimary : typeConfig.color}
        strokeWidth={isHighlighted ? 3 : 2}
      />

      {/* Type icon indicator */}
      <SvgText
        x={position.x}
        y={position.y + 4}
        textAnchor="middle"
        fill={colors.textPrimary}
        fontSize={12}
        fontWeight="bold"
      >
        {node.type[0].toUpperCase()}
      </SvgText>

      {/* Source indicator */}
      <Circle
        cx={position.x + nodeSize - 4}
        cy={position.y - nodeSize + 4}
        r={6}
        fill={
          node.source === 'human' ? colors.success :
          node.source === 'machine' ? colors.accent :
          colors.warning
        }
        stroke={colors.background}
        strokeWidth={2}
      />
    </G>
  );
};

// Edge component
const GraphEdge: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  relation: string;
}> = ({ from, to, relation }) => {
  const color = relationColors[relation] || colors.textMuted;

  // Calculate arrow position
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const nodeRadius = 24;

  // Adjust start and end points to not overlap with nodes
  const startX = from.x + (dx / length) * nodeRadius;
  const startY = from.y + (dy / length) * nodeRadius;
  const endX = to.x - (dx / length) * (nodeRadius + 5);
  const endY = to.y - (dy / length) * (nodeRadius + 5);

  // Control point for curve
  const midX = (startX + endX) / 2;
  const midY = (startY + endY) / 2;
  const curvature = 20;
  const perpX = -dy / length * curvature;
  const perpY = dx / length * curvature;

  return (
    <G>
      {/* Edge line */}
      <Path
        d={`M ${startX} ${startY} Q ${midX + perpX} ${midY + perpY} ${endX} ${endY}`}
        stroke={color}
        strokeWidth={2}
        fill="none"
        opacity={0.7}
      />

      {/* Arrow head */}
      <Path
        d={`M ${endX} ${endY}
            L ${endX - 8 * (dx / length) + 4 * (dy / length)} ${endY - 8 * (dy / length) - 4 * (dx / length)}
            L ${endX - 8 * (dx / length) - 4 * (dy / length)} ${endY - 8 * (dy / length) + 4 * (dx / length)}
            Z`}
        fill={color}
        opacity={0.7}
      />
    </G>
  );
};

export const IntentGraph: React.FC<IntentGraphProps> = ({
  nodes,
  edges,
  highlightNodeId,
  onNodePress,
}) => {
  const positions = useMemo(() => layoutNodes(nodes, edges), [nodes, edges]);

  if (nodes.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No intent graph to display</Text>
        <Text style={styles.emptySubtext}>Start a session to build intent</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Graph SVG */}
      <Svg width={GRAPH_WIDTH} height={GRAPH_HEIGHT}>
        {/* Edges first (behind nodes) */}
        {edges.map((edge, index) => {
          const fromPos = positions.get(edge.from);
          const toPos = positions.get(edge.to);
          if (!fromPos || !toPos) return null;

          return (
            <GraphEdge
              key={`edge-${index}`}
              from={fromPos}
              to={toPos}
              relation={edge.relation}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const position = positions.get(node.id);
          if (!position) return null;

          return (
            <GraphNode
              key={node.id}
              node={node}
              position={position}
              isHighlighted={node.id === highlightNodeId}
            />
          );
        })}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Legend</Text>
        <View style={styles.legendRow}>
          {Object.entries(intentTypes).map(([type, config]) => (
            <View key={type} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: config.color }]} />
              <Text style={styles.legendText}>{config.label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.legendRow}>
          {Object.entries(relationColors).slice(0, 3).map(([relation, color]) => (
            <View key={relation} style={styles.legendItem}>
              <View style={[styles.legendLine, { backgroundColor: color }]} />
              <Text style={styles.legendText}>{relation}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Node Details Panel */}
      {highlightNodeId && (
        <NodeDetailPanel
          node={nodes.find(n => n.id === highlightNodeId)!}
        />
      )}
    </View>
  );
};

// Node detail panel
const NodeDetailPanel: React.FC<{ node: IntentNode }> = ({ node }) => {
  const typeConfig = intentTypes[node.type];

  return (
    <View style={styles.detailPanel}>
      <View style={styles.detailHeader}>
        <View style={[styles.typeBadge, { backgroundColor: typeConfig.color + '30' }]}>
          <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>
            {typeConfig.label}
          </Text>
        </View>
        <View style={[
          styles.sourceBadge,
          { backgroundColor: node.source === 'human' ? colors.success + '30' : colors.accent + '30' }
        ]}>
          <Text style={[
            styles.sourceBadgeText,
            { color: node.source === 'human' ? colors.success : colors.accent }
          ]}>
            {node.source}
          </Text>
        </View>
      </View>
      <Text style={styles.detailContent}>{node.content}</Text>
      <View style={styles.uncertaintyRow}>
        <Text style={styles.uncertaintyLabel}>Uncertainty:</Text>
        <Text style={styles.uncertaintyValue}>
          Human: {(node.uncertainty.human * 100).toFixed(0)}% |
          Machine: {(node.uncertainty.machine * 100).toFixed(0)}%
        </Text>
      </View>
    </View>
  );
};

// Compact graph for smaller spaces
export const IntentGraphMini: React.FC<{
  nodeCount: number;
  edgeCount: number;
  alignmentScore: number;
}> = ({ nodeCount, edgeCount, alignmentScore }) => {
  return (
    <View style={styles.miniContainer}>
      <View style={styles.miniStats}>
        <View style={styles.miniStat}>
          <Text style={styles.miniStatValue}>{nodeCount}</Text>
          <Text style={styles.miniStatLabel}>Intents</Text>
        </View>
        <View style={styles.miniStat}>
          <Text style={styles.miniStatValue}>{edgeCount}</Text>
          <Text style={styles.miniStatLabel}>Relations</Text>
        </View>
        <View style={styles.miniStat}>
          <Text style={[styles.miniStatValue, { color: alignmentScore > 0.7 ? colors.success : colors.warning }]}>
            {(alignmentScore * 100).toFixed(0)}%
          </Text>
          <Text style={styles.miniStatLabel}>Aligned</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  empty: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  emptySubtext: {
    color: colors.textMuted,
    fontSize: 12,
  },
  legend: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendTitle: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 4,
  },
  legendLine: {
    width: 16,
    height: 3,
    borderRadius: 1,
    marginRight: 4,
  },
  legendText: {
    color: colors.textMuted,
    fontSize: 10,
  },
  detailPanel: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailHeader: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  typeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  sourceBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  detailContent: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  uncertaintyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uncertaintyLabel: {
    color: colors.textMuted,
    fontSize: 11,
    marginRight: spacing.sm,
  },
  uncertaintyValue: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  miniContainer: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  miniStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  miniStat: {
    alignItems: 'center',
  },
  miniStatValue: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: 'bold',
  },
  miniStatLabel: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
});

export default IntentGraph;
