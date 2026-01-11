/**
 * Intent Bridge Mobile App
 *
 * The glassbox interface for human-machine co-evolution.
 * Everything is visible. Nothing is hidden.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Screens
import { HomeScreen } from './src/screens/HomeScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { GlassboxScreen } from './src/screens/GlassboxScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

// Components
import { FloatingGlassbox } from './src/components/FloatingGlassbox';

// Services
import { useWebSocket } from './src/hooks/useWebSocket';
import { useStore } from './src/services/store';

// Theme
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();

export default function App() {
  const { connect, isConnected } = useWebSocket();
  const setConnected = useStore(state => state.setConnected);
  const sessionId = useStore(state => state.sessionId);

  useEffect(() => {
    connect();
  }, []);

  useEffect(() => {
    setConnected(isConnected);
  }, [isConnected]);

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              headerStyle: {
                backgroundColor: colors.backgroundLight,
              },
              headerTintColor: colors.textPrimary,
              headerTitleStyle: {
                fontWeight: 'bold',
              },
              contentStyle: {
                backgroundColor: colors.background,
              },
            }}
          >
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ title: 'Intent Bridge' }}
            />
            <Stack.Screen
              name="Session"
              component={SessionScreen}
              options={{ title: 'Co-Evolution Session' }}
            />
            <Stack.Screen
              name="Glassbox"
              component={GlassboxScreen}
              options={{ title: 'Glassbox View' }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ title: 'Settings' }}
            />
          </Stack.Navigator>
        </NavigationContainer>

        {/* Floating Glassbox - Always visible when session active */}
        {sessionId && <FloatingGlassbox />}

        <StatusBar style="light" />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
