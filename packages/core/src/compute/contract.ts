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
  session_id: number;
  tool: 'NotebookPython';
  status: 'pending' | 'claimed' | 'running' | 'completed' | 'failed' | 'cancelled';
  input: { code: string; language: 'python' };
  output: unknown;
  logs: string[];
  error: { code: string; message: string; details?: unknown } | null;
  artifacts: unknown[];
  created_at: string;
  updated_at: string;
}

export interface ComputeJobCreateRequest {
  session_id: number;
  tool: 'NotebookPython';
  input: { code: string; language: 'python' };
}

export interface ComputeJobQuery {
  session_id?: number;
  status?: ComputeJob['status'];
}

export interface ComputeJobResult {
  job: ComputeJob;
  logs: string[];
}

export interface ComputeJobResults {
  job: ComputeJob;
  artifacts: unknown[];
}

export interface ComputeTool {
  id: string;
  name: string;
  description: string;
  inputSchema: unknown; // JSON Schema
  outputSchema: unknown; // JSON Schema
  handler: (input: unknown) => Promise<unknown>;
}

// Types alignés sur l’API Django ComputeEverywhere actuelle
export interface ComputeEverywhereSession {
  id: number;
  machine_name: string;
  memory_gb: number;
  threads_requested: number;
  starts_at: string;
  ends_at: string;
  status: string;
  payment_status: string;
  workspace_status: string;
  workspace_failure_reason?: string;
  workspace_updated_at?: string | null;
  cleanup_logged_at?: string | null;
  access_available?: boolean;
  threads_consumed?: number;
}

export interface ComputeEverywhereWorkspace {
  reservation_id: number;
  workspace_status: string;
  workspace_updated_at?: string | null;
  access_available: false;
  notice: string;
}

export interface ComputeEverywhereAuth {
  token: string;
  expiresAt?: string;
  scopes?: string[];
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
  NOT_CONFIGURED: 'not_configured',
  TIMEOUT: 'timeout',
  RATE_LIMITED: 'rate_limited',
  INTERNAL_ERROR: 'internal_error',
} as const;
