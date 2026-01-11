/**
 * Home Screen
 *
 * Main entry point - start a new session or view system status.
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

export function HomeScreen({ navigation }: any) {
  const [intent, setIntent] = useState('');
  const [loading, setLoading] = useState(false);

  const connected = useStore((state) => state.connected);
  const setSessionId = useStore((state) => state.setSessionId);

  const handleStartSession = async () => {
    if (!intent.trim()) return;

    setLoading(true);
    try {
      const result = await api.createSession(intent);
      setSessionId(result.session_id);
      navigation.navigate('Session');
    } catch (err) {
      console.error('Failed to create session:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Connection Status */}
      <View style={styles.statusBar}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: connected ? '#27ae60' : '#e74c3c' },
          ]}
        />
        <Text style={styles.statusText}>
          {connected ? 'Connected' : 'Disconnected'}
        </Text>
      </View>

      {/* Hero Section */}
      <View style={styles.hero}>
        <Text style={styles.title}>Intent Bridge</Text>
        <Text style={styles.subtitle}>
          Human-Machine Co-Evolution of Intent
        </Text>
      </View>

      {/* New Session */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Start New Session</Text>
        <Text style={styles.sectionDescription}>
          Express your intent. The system will help clarify and evolve it with you.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="What do you want to build or achieve?"
          placeholderTextColor="#666"
          value={intent}
          onChangeText={setIntent}
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity
          style={[
            styles.button,
            (!intent.trim() || loading) && styles.buttonDisabled,
          ]}
          onPress={handleStartSession}
          disabled={!intent.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Begin Co-Evolution</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Glassbox')}
        >
          <Text style={styles.actionIcon}>🔍</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>View Glassbox</Text>
            <Text style={styles.actionDescription}>
              See all agent activity in real-time
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={styles.actionIcon}>⚙️</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Settings</Text>
            <Text style={styles.actionDescription}>
              Configure server and preferences
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>What is Intent Bridge?</Text>
        <Text style={styles.infoText}>
          A shared representational layer where human intent can be expressed,
          examined, and evolved by both human and machine before becoming
          implementation.
        </Text>
        <Text style={styles.infoHighlight}>
          The missing layer for the agentic era.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#16213e',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#1a1a2e',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: '#888',
    fontSize: 12,
  },
  hero: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
  },
  section: {
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#2a4a6a',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: '#888',
  },
  infoSection: {
    padding: 16,
    margin: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#aaa',
    lineHeight: 20,
    marginBottom: 8,
  },
  infoHighlight: {
    fontSize: 14,
    color: '#3498db',
    fontStyle: 'italic',
  },
});
