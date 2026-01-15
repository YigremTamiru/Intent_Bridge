/**
 * Settings Screen
 *
 * Configure server URL and app preferences.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useStore } from '../services/store';
import { useWebSocket } from '../hooks/useWebSocket';

export function SettingsScreen() {
  const serverUrl = useStore((state) => state.serverUrl);
  const setServerUrl = useStore((state) => state.setServerUrl);
  const connected = useStore((state) => state.connected);
  const reset = useStore((state) => state.reset);

  const { connect, disconnect } = useWebSocket();

  const [urlInput, setUrlInput] = useState(serverUrl);

  const handleSaveUrl = () => {
    setServerUrl(urlInput);
    disconnect();
    setTimeout(() => connect(), 500);
    Alert.alert('Saved', 'Server URL updated. Reconnecting...');
  };

  const handleReset = () => {
    Alert.alert(
      'Reset App',
      'This will clear all session data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            reset();
            Alert.alert('Reset', 'App data cleared.');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Connection Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Connection</Text>

        <View style={styles.statusRow}>
          <Text style={styles.label}>Status:</Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: connected ? '#27ae6030' : '#e74c3c30' },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: connected ? '#27ae60' : '#e74c3c' },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: connected ? '#27ae60' : '#e74c3c' },
              ]}
            >
              {connected ? 'Connected' : 'Disconnected'}
            </Text>
          </View>
        </View>
      </View>

      {/* Server URL */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Server URL</Text>
        <Text style={styles.sectionDescription}>
          The URL of the Intent Bridge backend server.
        </Text>

        <TextInput
          style={styles.input}
          value={urlInput}
          onChangeText={setUrlInput}
          placeholder="http://localhost:8090"
          placeholderTextColor="#666"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSaveUrl}>
          <Text style={styles.saveButtonText}>Save & Reconnect</Text>
        </TouchableOpacity>
      </View>

      {/* LLM Provider */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>LLM Provider</Text>
        <Text style={styles.sectionDescription}>
          Free API providers for agent intelligence.
        </Text>

        <View style={styles.providerCard}>
          <Text style={styles.providerName}>Groq</Text>
          <Text style={styles.providerDescription}>
            Fast inference, free tier available. Uses Llama 3.1.
          </Text>
          <View style={styles.providerBadge}>
            <Text style={styles.providerBadgeText}>Active</Text>
          </View>
        </View>

        <View style={styles.providerCard}>
          <Text style={styles.providerName}>OpenRouter</Text>
          <Text style={styles.providerDescription}>
            Multiple models, some free. Mistral, Gemma, etc.
          </Text>
          <View style={[styles.providerBadge, styles.inactiveBadge]}>
            <Text style={styles.inactiveBadgeText}>Alternative</Text>
          </View>
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>

        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>Intent Bridge</Text>
          <Text style={styles.aboutVersion}>Version 0.1.0</Text>
          <Text style={styles.aboutDescription}>
            A shared representational layer for human-machine co-evolution of
            intent. The missing layer for the agentic era.
          </Text>
        </View>
      </View>

      {/* Danger Zone */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Danger Zone</Text>

        <TouchableOpacity style={styles.dangerButton} onPress={handleReset}>
          <Text style={styles.dangerButtonText}>Reset App Data</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#16213e',
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a4e',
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
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: '#888',
    marginRight: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    color: '#fff',
    fontSize: 14,
    marginBottom: 12,
  },
  saveButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  providerCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  providerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#27ae6030',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  providerBadgeText: {
    fontSize: 12,
    color: '#27ae60',
    fontWeight: '500',
  },
  inactiveBadge: {
    backgroundColor: '#88888830',
  },
  inactiveBadgeText: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
  },
  aboutCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 16,
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  aboutVersion: {
    fontSize: 14,
    color: '#3498db',
    marginBottom: 12,
  },
  aboutDescription: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
  },
  dangerButton: {
    backgroundColor: '#e74c3c30',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  dangerButtonText: {
    color: '#e74c3c',
    fontSize: 14,
    fontWeight: '600',
  },
});
