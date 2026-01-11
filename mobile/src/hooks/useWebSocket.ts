/**
 * WebSocket Hook
 *
 * Manages real-time connection to the Intent Bridge backend.
 * Receives glassbox updates and sends human input.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '../services/store';
import { haptics, handleAlignmentChange } from '../services/haptics';

const RECONNECT_DELAY = 3000;
const PING_INTERVAL = 30000;

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prevAlignmentRef = useRef<number>(1.0);

  const serverUrl = useStore((state) => state.serverUrl);
  const setGlassboxState = useStore((state) => state.setGlassboxState);
  const addEvent = useStore((state) => state.addEvent);

  const connect = useCallback(() => {
    // Clear any existing connection
    if (wsRef.current) {
      wsRef.current.close();
    }

    // Convert HTTP URL to WS URL
    const wsUrl = serverUrl.replace(/^http/, 'ws') + '/ws';

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        haptics.connectionChanged();

        // Start ping interval
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, PING_INTERVAL);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleMessage(data);
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        haptics.connectionChanged();

        // Clear ping interval
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }

        // Schedule reconnect
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Attempting to reconnect...');
          connect();
        }, RECONNECT_DELAY);
      };
    } catch (err) {
      console.error('Failed to create WebSocket:', err);
      setIsConnected(false);
    }
  }, [serverUrl]);

  const disconnect = useCallback(() => {
    // Clear timeouts
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }

    // Close connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnected(false);
  }, []);

  const send = useCallback((message: object) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  }, []);

  const sendHumanInput = useCallback(
    (input: string, inputType: string = 'text') => {
      haptics.intentCaptured();
      send({
        type: 'human_input',
        input,
        input_type: inputType,
      });
    },
    [send]
  );

  const handleMessage = useCallback(
    (data: any) => {
      switch (data.type) {
        case 'initial_state':
          setGlassboxState(data.state);
          break;

        case 'update':
          if (data.state) {
            // Check for alignment changes and trigger haptics
            const currentAlignment = data.state.alignment?.score ?? 1.0;
            handleAlignmentChange(prevAlignmentRef.current, currentAlignment);
            prevAlignmentRef.current = currentAlignment;

            setGlassboxState(data.state);
          }
          if (data.event) {
            // Trigger haptic for significant events
            if (data.event.type === 'agent_activated') {
              haptics.agentActivated();
            } else if (data.event.type === 'agent_completed') {
              haptics.agentCompleted();
            } else if (data.event.type === 'intent_captured') {
              haptics.intentCaptured();
            }
            addEvent({
              id: data.event.id,
              type: data.event.type,
              source: data.event.source_id,
              message: JSON.stringify(data.event.payload),
              timestamp: data.event.timestamp,
              style: {
                importance: data.event.importance || 'normal',
                icon: 'info',
                color: '#3498db',
              },
            });
          }
          break;

        case 'pong':
          // Keep-alive response, no action needed
          break;

        default:
          console.log('Unknown message type:', data.type);
      }
    },
    [setGlassboxState, addEvent]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    connect,
    disconnect,
    send,
    sendHumanInput,
  };
}
