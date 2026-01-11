/**
 * API Service
 *
 * HTTP client for the Intent Bridge backend.
 */

import { useStore } from './store';

class ApiService {
  private getBaseUrl(): string {
    return useStore.getState().serverUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.getBaseUrl()}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API Error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // Health check
  async health(): Promise<{ status: string }> {
    return this.request('/health');
  }

  // Get current status
  async status(): Promise<any> {
    return this.request('/status');
  }

  // Session management

  async createSession(intent: string, name?: string): Promise<{
    session_id: string;
    clarity: number;
    phase: string;
    inferences: any[];
  }> {
    return this.request('/session', {
      method: 'POST',
      body: JSON.stringify({ intent, name }),
    });
  }

  async clarify(message: string, targetNodeId?: string): Promise<any> {
    return this.request('/session/clarify', {
      method: 'POST',
      body: JSON.stringify({
        message,
        target_node_id: targetNodeId,
      }),
    });
  }

  async validate(
    nodeId: string,
    isValid: boolean,
    correction?: string
  ): Promise<any> {
    return this.request('/session/validate', {
      method: 'POST',
      body: JSON.stringify({
        node_id: nodeId,
        is_valid: isValid,
        correction,
      }),
    });
  }

  async getPendingValidations(): Promise<{ pending: any[] }> {
    return this.request('/session/pending');
  }

  async synthesize(): Promise<any> {
    return this.request('/session/synthesize', {
      method: 'POST',
    });
  }

  async verify(outputDescription: string): Promise<any> {
    return this.request('/session/verify', {
      method: 'POST',
      body: JSON.stringify({
        output_description: outputDescription,
      }),
    });
  }

  async completeSession(): Promise<any> {
    return this.request('/session/complete', {
      method: 'POST',
    });
  }

  async getIntentVisualization(): Promise<{ visualization: string }> {
    return this.request('/session/intent');
  }

  // Glassbox

  async getGlassboxState(): Promise<any> {
    return this.request('/glassbox/state');
  }

  async getGlassboxEvents(limit: number = 50): Promise<{ events: any[] }> {
    return this.request(`/glassbox/events?limit=${limit}`);
  }
}

export const api = new ApiService();
