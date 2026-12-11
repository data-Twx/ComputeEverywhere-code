/*
 * Compute Contract Module 1
 * Ce contrat définit les interfaces et types partagés entre le client ComputeEverywhere
 * et le backend pour les opérations de calcul agentique.
 * Il est conçu pour être utilisé par le notebook Python et les outils compute.
 *
 * Spécifications :
 * - Basé sur l'API ComputeEverywhere (ComputeEverywhere API spec)
 * - Utilise des types stricts pour éviter les erreurs de runtime
 * - Compatible avec la branche vscode-v1.0.1 d'opencode
 * - Prêt pour l'intégration avec l'API CE (ComputeEverywhere)
 */

export interface ComputeJob {
  id: string;
  agentId: string;
  workspaceId: string;
  sessionId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  input: unknown; // JSON-serializable input
  output?: unknown; // JSON-serializable output
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  meta?: Record<string, unknown>;
}

export interface ComputeJobCreateRequest {
  agentId: string;
  workspaceId: string;
  sessionId: string;
  input: unknown;
  meta?: Record<string, unknown>;
}

export interface ComputeJobQuery {
  agentId?: string;
  workspaceId?: string;
  sessionId?: string;
  status?: ComputeJob['status'];
  limit?: number;
  offset?: number;
}

export interface ComputeJobResult {
  job: ComputeJob;
  logs?: string[];
}

export interface ComputeTool {
  id: string;
  name: string;
  description: string;
  inputSchema: unknown; // JSON Schema
  outputSchema: unknown; // JSON Schema
  handler: (input: unknown) => Promise<unknown>;
}

// Types pour l'API ComputeEverywhere (à intégrer avec les endpoints /sessions/access, /workspace, /compute)
export interface ComputeEverywhereSession {
  id: string;
  workspaceId: string;
  agentId: string;
  status: 'active' | 'inactive' | 'error';
  createdAt: string;
  expiresAt?: string;
  meta?: Record<string, unknown>;
}

export interface ComputeEverywhereWorkspace {
  id: string;
  name: string;
  ownerId: string;
  status: 'ready' | 'busy' | 'error';
  computeConfig: {
    maxConcurrency?: number;
    maxMemory?: number; // en Mo
    maxTimeout?: number; // en secondes
    gpuEnabled?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ComputeEverywhereAuth {
  token: string;
  expiresAt: string;
  scopes: string[];
}

// --- Errors ---
export class ComputeError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ComputeError';
  }
}

export const COMPUTE_ERRORS = {
  INVALID_INPUT: 'invalid_input',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
  NOT_FOUND: 'not_found',
  SERVICE_UNAVAILABLE: 'service_unavailable',
  TIMEOUT: 'timeout',
  RATE_LIMITED: 'rate_limited',
  INTERNAL_ERROR: 'internal_error',
} as const;
