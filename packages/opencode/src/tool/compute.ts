import { Tool } from './tool'
import z from 'zod'
import { Effect } from 'effect'
import { Env } from '../env'
import { ComputeError, COMPUTE_ERRORS } from '../../../core/src/compute/contract'
import { computeHttpClient } from '../../../core/src/compute/transport'
import DESCRIPTION from './compute.txt'

const params = z.object({
  code: z.string().min(1).max(64_000).describe('Script Python à déléguer.'),
  session_id: z.string().regex(/^\d+$/).max(128).describe('ID numérique de réservation ComputeEverywhere.'),
}).strict()

type Meta = { job_id?: string; status: string; session_id: string; truncated: boolean }

export const ComputeNotebookTool = Tool.define<typeof params, Meta, never>(
  'compute_notebook_python',
  Effect.succeed({
    description: DESCRIPTION,
    parameters: params,
    execute: (args, ctx) =>
      Effect.gen(function* () {
        yield* ctx.ask({
          permission: 'compute',
          patterns: [args.session_id],
          always: [],
          metadata: { session_id: args.session_id, code_length: args.code.length },
        })
        const fail = (err: unknown) => ({
          title: 'ComputeEverywhere',
          output: err instanceof ComputeError ? `${err.code}: ${err.message}` : err instanceof Error ? err.message : 'Échec de la délégation distante.',
          metadata: { status: 'failed', session_id: args.session_id, truncated: false },
        })
        return yield* Effect.tryPromise({
          try: async () => {
            const token = Env.get('COMPUTEEVERYWHERE_API_TOKEN')
            if (!token) throw new ComputeError(COMPUTE_ERRORS.NOT_CONFIGURED, 'Configurez COMPUTEEVERYWHERE_API_TOKEN pour déléguer un job.')
            await computeHttpClient.initialize(token)
            const ses = await computeHttpClient.getRenterSession(args.session_id)
            if (!ses.success) throw new ComputeError(ses.error.code, ses.error.message, ses.error.details)
            if (ses.data.payment_status !== 'paid' || ses.data.status !== 'confirmed') {
              throw new ComputeError(COMPUTE_ERRORS.FORBIDDEN, 'La réservation doit être payée et confirmée.')
            }
            if (ses.data.workspace_status !== 'running') {
              throw new ComputeError(COMPUTE_ERRORS.SERVICE_UNAVAILABLE, 'La session ComputeEverywhere n’est pas prête. Aucun job n’a été soumis.')
            }
            const res = await computeHttpClient.submitJob({ session_id: Number(args.session_id), tool: 'NotebookPython', input: { code: args.code, language: 'python' } })
            if (!res.success) throw new ComputeError(res.error.code, res.error.message, res.error.details)
            const id = res.data.id
            if (!id || res.data.status !== 'pending') throw new ComputeError(COMPUTE_ERRORS.SERVICE_UNAVAILABLE, 'Réponse API job invalide.')
            const state = res.data.status
            const output = `Job ${id} créé en file d’attente (statut : ${state}). Aucun worker distant ne l’exécute actuellement; aucun résultat de calcul n’est disponible.`
            return {
              title: `ComputeEverywhere job ${id}`,
              output,
              metadata: { job_id: id, status: state, session_id: args.session_id, truncated: false },
            }
          },
          catch: (err) => new Error(err instanceof Error ? err.message : 'Échec de délégation.', { cause: err }),
        }).pipe(Effect.catch((err) => Effect.succeed(fail(err))))
      }),
  }),
)
