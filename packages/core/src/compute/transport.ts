/*
 * Compute Transport Module 2
 * Gestion des requêtes HTTP signées vers l'API ComputeEverywhere (CE).
 * Responsable de la communication avec les endpoints CE : /sessions/access, /workspace, /compute/jobs, etc.
 *
 * Spécifications :
 * - Utilise des tokens signés (JWT) pour l'authentification.
 * - Gère les timeouts et les retries automatiques.
 * - Uniformise les erreurs via les types du Module 1 (contract.ts).
 * - Compatible avec la branche vscode-v1.0.1 d'opencode.
 */

import { ComputeError, COMPUTE_ERRORS, ComputeEverywhereAuth } from './contract';

// --- Config ---
const COMPUTE_EVERYWHERE_API_BASE_URL = process.env.COMPUTE_EVERYWHERE_API_BASE_URL || 'https://api.computeeverywhere.com';
const MAX_RETRIES = 3;
const REQUEST_TIMEOUT_MS = 10_000; // 10s
const RETRY_DELAY_MS = 1_000; // 1s entre les retries

// --- Types ---
interface ComputeRequestOptions {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  maxRetries?: number;
  timeoutMs?: number;
}

interface ComputeResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// --- Client HTTP ---
class ComputeHttpClient {
  private auth: ComputeEverywhereAuth | null = null;

  constructor() {}

  async initialize(sessionToken: string): Promise<void> {
    this.auth = {
      token: sessionToken,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 min par défaut
      scopes: ['compute:read', 'compute:write'],
    };
  }

  async request<T>(options: ComputeRequestOptions): Promise<ComputeResponse<T>> {
    const { path, method, body, headers = {}, maxRetries = MAX_RETRIES, timeoutMs = REQUEST_TIMEOUT_MS } = options;

    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (!this.auth) {
          throw new ComputeError(
            COMPUTE_ERRORS.UNAUTHORIZED,
            'Authentification requise. Appelez initialize() d\'abord.',
          );
        }

        const url = new URL(`${COMPUTE_EVERYWHERE_API_BASE_URL}${path}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const response = await fetch(url.toString(), {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.auth.token}`,
            ...headers,
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new ComputeError(
            COMPUTE_ERRORS.SERVICE_UNAVAILABLE,
            `Requête échouée : ${response.status} ${response.statusText}`,
            { status: response.status, body: errorData },
          );
        }

        const data = (await response.json()) as T;

        return { success: true, data };
      } catch (error) {
        lastError = error;
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        }
      }
    }

    if (lastError instanceof ComputeError) {
      return { success: false, error: { code: lastError.code, message: lastError.message, details: lastError.details } };
    } else if (lastError instanceof Error) {
      return { success: false, error: { code: COMPUTE_ERRORS.INTERNAL_ERROR, message: lastError.message } };
    } else {
      return { success: false, error: { code: COMPUTE_ERRORS.INTERNAL_ERROR, message: 'Erreur inconnue lors de la requête.' } };
    }
  }

  // --- Méthodes spécifiques aux endpoints CE ---

  async createSession(agentId: string, workspaceId: string): Promise<ComputeResponse<ComputeEverywhereAuth>> {
    return this.request<ComputeEverywhereAuth>({
      path: '/sessions/access',
      method: 'POST',
      body: { agentId, workspaceId },
    });
  }

  async createWorkspace(name: string, computeConfig?: Record<string, unknown>): Promise<ComputeResponse<{ workspaceId: string; status: string; computeConfig: Record<string, unknown> }>> {
    return this.request({
      path: '/workspace',
      method: 'POST',
      body: { name, computeConfig },
    });
  }

  async createComputeJob(sessionId: string, input: unknown): Promise<ComputeResponse<{ jobId: string; status: string; createdAt: string }>> {
    return this.request({
      path: '/compute/jobs',
      method: 'POST',
      body: { sessionId, input },
    });
  }

  async getComputeJob(jobId: string): Promise<ComputeResponse<{ job: unknown; logs?: string[] }>> {
    return this.request({
      path: `/compute/jobs/${jobId}`,
      method: 'GET',
    });
  }

  async cancelComputeJob(jobId: string): Promise<ComputeResponse<{ success: boolean }>> {
    return this.request({
      path: `/compute/jobs/${jobId}/cancel`,
      method: 'POST',
    });
  }
}

// --- Instance globale ---
export const computeHttpClient = new ComputeHttpClient();

export { ComputeHttpClient, ComputeRequestOptions, ComputeResponse };
