/**
 * Session Screen
 *
 * The main co-evolution interface.
 * Human interacts with the system to clarify and evolve intent.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useStore } from '../services/store';
import { api } from '../services/api';

export function SessionScreen({ navigation }: any) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const glassbox = useStore((state) => state.glassbox);
  const pendingValidations = useStore((state) => state.pendingValidations);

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

  return (
    <View style={styles.container}>
      {/* Phase Indicator */}
      <View style={styles.phaseBar}>
        <Text style={styles.phaseLabel}>Phase:</Text>
        <Text style={styles.phaseValue}>
          {glassbox?.header.phase_label || 'Ready'}
        </Text>
        <View style={styles.alignmentMini}>
          <Text
            style={[
              styles.alignmentMiniText,
              { color: glassbox?.alignment.color || '#888' },
            ]}
          >
            {glassbox?.alignment.percentage || '100%'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Pending Validations */}
        {pendingValidations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Validations</Text>
            <Text style={styles.sectionDescription}>
              Review machine inferences and validate or reject.
            </Text>

            {pendingValidations.map((validation) => (
              <View key={validation.id} style={styles.validationCard}>
                <Text style={styles.validationText}>
                  {validation.inference || validation.item}
                </Text>
                <Text style={styles.confidenceText}>
                  Confidence: {((validation.confidence || 0.5) * 100).toFixed(0)}%
                </Text>
                <View style={styles.validationButtons}>
                  <TouchableOpacity
                    style={[styles.validationButton, styles.approveButton]}
                    onPress={() => handleValidate(validation.node_id, true)}
                  >
                    <Text style={styles.buttonText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.validationButton, styles.rejectButton]}
                    onPress={() => handleValidate(validation.node_id, false)}
                  >
                    <Text style={styles.buttonText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Current Intents */}
        {glassbox?.intents && glassbox.intents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Intent Understanding</Text>

            {glassbox.intents.map((intent) => (
              <View key={intent.id} style={styles.intentCard}>
                <View style={styles.intentHeader}>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: intent.type_badge.color + '30' },
                    ]}
                  >
                    <Text
                      style={[styles.typeBadgeText, { color: intent.type_badge.color }]}
                    >
                      {intent.type_badge.text}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.sourceBadge,
                      {
                        backgroundColor: intent.source_badge.is_human
                          ? '#27ae6030'
                          : '#9b59b630',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sourceBadgeText,
                        { color: intent.source_badge.is_human ? '#27ae60' : '#9b59b6' },
                      ]}
                    >
                      {intent.source_badge.text}
                    </Text>
                  </View>
                </View>
                <Text style={styles.intentContent}>{intent.content}</Text>

                {/* Uncertainty Bars */}
                <View style={styles.uncertaintyBars}>
                  <View style={styles.uncertaintyRow}>
                    <Text style={styles.uncertaintyLabel}>
                      {intent.uncertainty_bars.human.label}
                    </Text>
                    <View style={styles.uncertaintyBar}>
                      <View
                        style={[
                          styles.uncertaintyFill,
                          { width: intent.uncertainty_bars.human.width },
                        ]}
                      />
                    </View>
                  </View>
                  <View style={styles.uncertaintyRow}>
                    <Text style={styles.uncertaintyLabel}>
                      {intent.uncertainty_bars.machine.label}
                    </Text>
                    <View style={styles.uncertaintyBar}>
                      <View
                        style={[
                          styles.uncertaintyFill,
                          {
                            width: intent.uncertainty_bars.machine.width,
                            backgroundColor: '#9b59b6',
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Glassbox')}
          >
            <Text style={styles.actionButtonText}>View Glassbox</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.synthesizeButton]}
            onPress={handleSynthesize}
            disabled={loading}
          >
            <Text style={styles.actionButtonText}>Synthesize Intent</Text>
          </TouchableOpacity>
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
        />
        <TouchableOpacity
          style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
          onPress={handleClarify}
          disabled={!message.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.sendButtonText}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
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
    padding: 12,
    backgroundColor: '#1a1a2e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
  },
  phaseLabel: {
    fontSize: 14,
    color: '#888',
    marginRight: 8,
  },
  phaseValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
    flex: 1,
  },
  alignmentMini: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#2a2a4e',
    borderRadius: 4,
  },
  alignmentMiniText: {
    fontSize: 12,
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
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  validationCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#f39c12',
  },
  validationText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
  },
  confidenceText: {
    fontSize: 12,
    color: '#888',
    marginBottom: 12,
  },
  validationButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  validationButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#27ae60',
  },
  rejectButton: {
    backgroundColor: '#e74c3c',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  intentCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  intentHeader: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  sourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  intentContent: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
    marginBottom: 12,
  },
  uncertaintyBars: {},
  uncertaintyRow: {
    marginBottom: 8,
  },
  uncertaintyLabel: {
    fontSize: 10,
    color: '#888',
    marginBottom: 4,
  },
  uncertaintyBar: {
    height: 4,
    backgroundColor: '#2a2a4e',
    borderRadius: 2,
  },
  uncertaintyFill: {
    height: '100%',
    backgroundColor: '#3498db',
    borderRadius: 2,
  },
  actionButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  synthesizeButton: {
    backgroundColor: '#27ae60',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
  },
  sendButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#2a4a6a',
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
