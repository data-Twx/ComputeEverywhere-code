/*
 * Compute UI Module 4
 * Gestion de l'interface utilisateur temps réel pour le suivi des jobs ComputeEverywhere.
 * Responsable de l'abonnement aux logs, résultats, et statut des jobs en temps réel.
 *
 * Spécifications :
 * - Utilise des WebSockets ou Server-Sent Events (SSE) pour les mises à jour.
 * - Fournit des hooks ou utilitaires pour l'UI (React, Vue, etc.).
 * - Les abonnements doivent être **nettoyés** pour éviter les fuites mémoire.
 * - Les outils doivent être **rejouables** (ex: reconnexion automatique en cas d'erreur).
 * - Compatible avec la branche vscode-v1.0.1 d'opencode.
 * - À implémenter par le dev API CE après intégration avec l'API CE.
 */

import { ComputeJob, ComputeError, COMPUTE_ERRORS } from './contract';

// --- Types ---
interface JobUpdate {
  job: ComputeJob;
  logs?: string[];
}

interface UiSubscription {
  unsubscribe: () => void;
}

// --- Client UI (stub) ---
class ComputeUiClient {
  private eventSource: EventSource | null = null;
  private listeners: Map<string, (update: JobUpdate) => void> = new Map();

  constructor() {}

  // S'abonner aux mises à jour d'un job
  subscribeToJob(jobId: string, onUpdate: (update: JobUpdate) => void): UiSubscription {
    if (this.eventSource) {
      throw new ComputeError(
        COMPUTE_ERRORS.INTERNAL_ERROR,
        'Un abonnement est déjà actif. Appelez unsubscribe() d\'abord.',
      );
    }

    // Stub : pas d'implémentation réelle (à développer après intégration API CE)
    this.eventSource = new EventSource(`${process.env.COMPUTE_EVERYWHERE_API_BASE_URL || 'https://api.computeeverywhere.com'}/compute/jobs/${jobId}/stream`);

    this.eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as JobUpdate;
        onUpdate(data);
      } catch (error) {
        console.error('Erreur lors du parsing des mises à jour du job :', error);
      }
    };

    this.eventSource.onerror = (error) => {
      console.error('Erreur dans l\'abonnement au job :', error);
      this.unsubscribe();
    };

    this.listeners.set(jobId, onUpdate);

    return {
      unsubscribe: () => this.unsubscribe(jobId),
    };
  }

  // Se désabonner d'un job
  unsubscribe(jobId: string): void {
    if (this.listeners.has(jobId)) {
      this.listeners.delete(jobId);
    }

    if (this.listeners.size === 0 && this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  // Nettoyer tous les abonnements
  unsubscribeAll(): void {
    this.listeners.clear();
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }
}

// --- Instance globale ---
export const computeUiClient = new ComputeUiClient();

export { ComputeUiClient, JobUpdate, UiSubscription };
