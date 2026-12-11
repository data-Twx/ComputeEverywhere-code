/*
 * Compute Config Module 5
 * Gestion des sessions, workspaces, et paramètres ComputeEverywhere (CE).
 * Responsable de la configuration des ressources de calcul (CPU, mémoire, GPU, etc.).
 *
 * Spécifications :
 * - Utilise les types du Module 1 (contract.ts) pour les interfaces.
 * - Fournit des helpers pour créer/modifier des sessions et workspaces.
 * - Gère les limites de ressources (maxConcurrency, maxMemory, etc.).
 * - Compatible avec la branche vscode-v1.0.1 d'opencode.
 * - À implémenter par le dev API CE après intégration avec l'API CE.
 */

import { ComputeEverywhereSession, ComputeEverywhereWorkspace, ComputeError, COMPUTE_ERRORS } from './contract';

// --- Types ---
interface ComputeConfig {
  maxConcurrency?: number;
  maxMemory?: number; // en Mo
  maxTimeout?: number; // en secondes
  gpuEnabled?: boolean;
  environment?: Record<string, string>;
}

// --- Client de configuration CE (stub) ---
class ComputeConfigClient {
  constructor() {}

  // Créer une session CE
  async createSession(agentId: string, workspaceId: string): Promise<ComputeEverywhereSession> {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Méthode createSession non implémentée. À développer après intégration API CE.',
    );
  }

  // Récupérer une session CE
  async getSession(sessionId: string): Promise<ComputeEverywhereSession> {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Méthode getSession non implémentée. À développer après intégration API CE.',
    );
  }

  // Créer un workspace CE
  async createWorkspace(name: string, config?: ComputeConfig): Promise<ComputeEverywhereWorkspace> {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Méthode createWorkspace non implémentée. À développer après intégration API CE.',
    );
  }

  // Récupérer un workspace CE
  async getWorkspace(workspaceId: string): Promise<ComputeEverywhereWorkspace> {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Méthode getWorkspace non implémentée. À développer après intégration API CE.',
    );
  }

  // Rafraîchir une session (mettre à jour le token si nécessaire)
  async refreshSession(sessionId: string): Promise<ComputeEverywhereSession> {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Méthode refreshSession non implémentée. À développer après intégration API CE.',
    );
  }

  // Valider une configuration de ressources
  validateConfig(config: ComputeConfig): boolean {
    if (config.maxConcurrency && config.maxConcurrency <= 0) {
      throw new ComputeError(
        COMPUTE_ERRORS.INVALID_INPUT,
        'maxConcurrency doit être > 0',
      );
    }
    if (config.maxMemory && config.maxMemory <= 0) {
      throw new ComputeError(
        COMPUTE_ERRORS.INVALID_INPUT,
        'maxMemory doit être > 0',
      );
    }
    if (config.maxTimeout && config.maxTimeout <= 0) {
      throw new ComputeError(
        COMPUTE_ERRORS.INVALID_INPUT,
        'maxTimeout doit être > 0',
      );
    }
    return true;
  }
}

// --- Instance globale ---
export const computeConfigClient = new ComputeConfigClient();

export { ComputeConfigClient, ComputeConfig };
