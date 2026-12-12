import { ComputeError, COMPUTE_ERRORS, type ComputeTool } from './contract'

const unavailable = (id: string, name: string, desc: string): ComputeTool => ({
  id,
  name,
  description: desc,
  inputSchema: {
    type: 'object',
    properties: { code: { type: 'string' }, session_id: { type: 'string' } },
    required: ['code', 'session_id'],
    additionalProperties: false,
  },
  outputSchema: { type: 'object' },
  handler: async () => {
    throw new ComputeError(COMPUTE_ERRORS.NOT_CONFIGURED, `${name} est désactivé : le backend ne fournit pas ce runtime.`)
  },
})

const python: ComputeTool = {
  id: 'compute-notebook-python',
  name: 'ComputeEverywhere Python job',
  description: 'Outil cœur désactivé : utiliser l’outil OpenCode compute_notebook_python, qui valide la réservation avant soumission.',
  inputSchema: {
    type: 'object',
    properties: {
      code: { type: 'string', description: 'Script Python à déléguer' },
      session_id: { type: 'string', description: 'Réservation ComputeEverywhere active' },
    },
    required: ['code', 'session_id'],
    additionalProperties: false,
  },
  outputSchema: { type: 'object' },
  handler: async (input: unknown) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'Entrée Python invalide.')
    }
    const code = Reflect.get(input, 'code')
    const sid = Reflect.get(input, 'session_id')
    if (typeof code !== 'string' || !code.trim() || code.length > 64_000) {
      throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'Le script doit contenir entre 1 et 64000 caractères.')
    }
    if (typeof sid !== 'string' || !sid.trim() || sid.length > 128) {
      throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'Une session ComputeEverywhere active est requise.')
    }
    throw new ComputeError(COMPUTE_ERRORS.NOT_CONFIGURED, 'Utilisez le tool intégré à OpenCode; cet adaptateur cœur n’envoie aucun job.')
  },
}

export const computeTools = {
  NotebookPythonTool: python,
  NotebookRTool: unavailable('compute-notebook-r', 'Notebook R', 'Exécute du code R distant.'),
  BashScriptTool: unavailable('compute-bash', 'Script Bash', 'Exécute un script Bash distant.'),
}

export type ComputeToolId = keyof typeof computeTools

export const getTool = (id: ComputeToolId): ComputeTool => {
  const tool = computeTools[id]
  if (!tool) throw new ComputeError(COMPUTE_ERRORS.NOT_FOUND, `Outil ComputeEverywhere inconnu: ${id}`)
  return tool
}
