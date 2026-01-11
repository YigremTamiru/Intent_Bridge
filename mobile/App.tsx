/**
 * Intent Bridge Mobile App
 *
 * The glassbox interface for human-machine co-evolution.
 * Everything is visible. Nothing is hidden.
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Screens
import { HomeScreen } from './src/screens/HomeScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { GlassboxScreen } from './src/screens/GlassboxScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

// Services
import { useWebSocket } from './src/hooks/useWebSocket';
import { useStore } from './src/services/store';

const Stack = createNativeStackNavigator();

export default function App() {
  const { connect, isConnected } = useWebSocket();
  const setConnected = useStore(state => state.setConnected);

  useEffect(() => {
    connect();
  }, []);

  useEffect(() => {
    setConnected(isConnected);
  }, [isConnected]);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#1a1a2e',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            contentStyle: {
              backgroundColor: '#16213e',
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
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
