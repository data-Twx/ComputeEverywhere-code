/*
 * Compute Tools Module 3
 * Implémentation des outils de calcul pour l'API ComputeEverywhere (CE).
 * Ces outils sont des handlers qui exécutent du code (Python, R, etc.) dans un workspace CE.
 *
 * Spécifications :
 * - Chaque outil doit implémenter l'interface ComputeTool (Module 1).
 * - Les handlers doivent être **asynchrones** et retourner des résultats typés.
 * - Les erreurs doivent être levées via ComputeError (Module 1).
 * - Les outils sont **stubés** pour l'instant (notImplemented).
 * - À implémenter par le dev API CE après intégration avec l'API CE.
 */

import { ComputeTool, ComputeError, COMPUTE_ERRORS } from './contract';

// --- Outils stub (à implémenter après intégration API CE) ---

// Outil pour exécuter du code Python dans un notebook
const NotebookPythonTool: ComputeTool = {
  id: 'notebook-python',
  name: 'Notebook Python',
  description: 'Exécute du code Python dans un notebook ComputeEverywhere.',
  inputSchema: {
    type: 'object',
    properties: {
      code: { type: 'string', description: 'Code Python à exécuter' },
      language: { type: 'string', enum: ['python'], default: 'python' },
      sessionId: { type: 'string', description: 'ID de la session CE active' },
    },
    required: ['code', 'sessionId'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      stdout: { type: 'string' },
      stderr: { type: 'string' },
      result: { type: 'string' },
      error: { type: 'string' },
    },
  },
  handler: async (input: unknown) => {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Outil NotebookPythonTool non implémenté. À développer après intégration API CE.',
    );
  },
};

// Outil pour exécuter du code R dans un notebook
const NotebookRTool: ComputeTool = {
  id: 'notebook-r',
  name: 'Notebook R',
  description: 'Exécute du code R dans un notebook ComputeEverywhere.',
  inputSchema: {
    type: 'object',
    properties: {
      code: { type: 'string', description: 'Code R à exécuter' },
      language: { type: 'string', enum: ['r'], default: 'r' },
      sessionId: { type: 'string', description: 'ID de la session CE active' },
    },
    required: ['code', 'sessionId'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      stdout: { type: 'string' },
      stderr: { type: 'string' },
      result: { type: 'string' },
      error: { type: 'string' },
    },
  },
  handler: async (input: unknown) => {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Outil NotebookRTool non implémenté. À développer après intégration API CE.',
    );
  },
};

// Outil pour exécuter un script Bash
const BashScriptTool: ComputeTool = {
  id: 'bash-script',
  name: 'Script Bash',
  description: 'Exécute un script Bash dans un workspace ComputeEverywhere.',
  inputSchema: {
    type: 'object',
    properties: {
      script: { type: 'string', description: 'Script Bash à exécuter' },
      sessionId: { type: 'string', description: 'ID de la session CE active' },
    },
    required: ['script', 'sessionId'],
  },
  outputSchema: {
    type: 'object',
    properties: {
      stdout: { type: 'string' },
      stderr: { type: 'string' },
      exitCode: { type: 'number' },
      error: { type: 'string' },
    },
  },
  handler: async (input: unknown) => {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      'Outil BashScriptTool non implémenté. À développer après intégration API CE.',
    );
  },
};

// --- Index des outils ---
export const computeTools = {
  NotebookPythonTool,
  NotebookRTool,
  BashScriptTool,
};

export type ComputeToolId = keyof typeof computeTools;

// --- Helper pour récupérer un outil par ID ---
export const getTool = (id: ComputeToolId): ComputeTool => {
  const tool = computeTools[id];
  if (!tool) {
    throw new ComputeError(
      COMPUTE_ERRORS.NOT_FOUND,
      `Outil '${id}' introuvable. Options disponibles : ${Object.keys(computeTools).join(', ')}`,
    );
  }
  return tool;
};
