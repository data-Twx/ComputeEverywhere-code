import { ComputeError, COMPUTE_ERRORS, type ComputeEverywhereAuth, type ComputeEverywhereSession } from './contract'

const base = () => (process.env.COMPUTEEVERYWHERE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '')
const timeout = 10_000

type Options = { path: string; method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; timeoutMs?: number }
type Session = Pick<ComputeEverywhereSession, 'id' | 'status' | 'payment_status' | 'workspace_status'>
type Job = { id: string; session_id: number; tool: 'NotebookPython'; status: 'pending' | 'claimed' | 'running' | 'completed' | 'failed' | 'cancelled'; input: { code: string; language: 'python' }; output: unknown; logs: string[]; error: unknown; artifacts: unknown[]; created_at: string; updated_at: string }
type JobDetail = { job: Job; logs: string[] }
type SessionList = { results?: Session[] } | Session[]
type Result<T> = { success: true; data: T } | { success: false; error: { code: string; message: string; details?: unknown } }

class ComputeHttpClient {
  private auth: ComputeEverywhereAuth | null = null

  async initialize(token: string) {
    if (!token.trim()) throw new ComputeError(COMPUTE_ERRORS.UNAUTHORIZED, 'Le jeton ComputeEverywhere est vide.')
    this.auth = { token, expiresAt: '', scopes: ['compute:read', 'compute:write'] }
  }

  async request<T>(opts: Options): Promise<Result<T>> {
    if (!this.auth) return { success: false, error: { code: COMPUTE_ERRORS.UNAUTHORIZED, message: 'Authentification requise.' } }
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? timeout)
    try {
      const res = await fetch(new URL(opts.path.replace(/^\/+/, ''), `${base()}/`), {
        method: opts.method ?? 'GET',
        headers: {
          Authorization: `Bearer ${this.auth.token}`,
          ...(opts.body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
        signal: ctrl.signal,
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        const msg = typeof data?.detail === 'string' ? data.detail : `ComputeEverywhere API a répondu HTTP ${res.status}.`
        if (process.env.COMPUTEEVERYWHERE_DEBUG === 'true') console.error('[ComputeEverywhere]', opts.method ?? 'GET', opts.path, res.status, msg)
        const code = res.status === 401 ? COMPUTE_ERRORS.UNAUTHORIZED : res.status === 403 ? COMPUTE_ERRORS.FORBIDDEN : res.status === 404 ? COMPUTE_ERRORS.NOT_FOUND : res.status === 429 ? COMPUTE_ERRORS.RATE_LIMITED : res.status >= 500 ? COMPUTE_ERRORS.SERVICE_UNAVAILABLE : COMPUTE_ERRORS.INVALID_INPUT
        return { success: false, error: { code, message: msg, details: data } }
      }
      return { success: true, data: data as T }
    } catch (err) {
      const msg = ctrl.signal.aborted ? 'La requête ComputeEverywhere a dépassé son délai.' : err instanceof Error ? err.message : 'Erreur réseau inconnue.'
      if (process.env.COMPUTEEVERYWHERE_DEBUG === 'true') console.error('[ComputeEverywhere]', opts.method ?? 'GET', opts.path, msg)
      return { success: false, error: { code: ctrl.signal.aborted ? COMPUTE_ERRORS.TIMEOUT : COMPUTE_ERRORS.SERVICE_UNAVAILABLE, message: msg } }
    } finally {
      clearTimeout(timer)
    }
  }

  async getRenterSession(id: string) {
    const res = await this.request<SessionList>({ path: '/sessions/', timeoutMs: timeout })
    if (!res.success) return res
    const list = Array.isArray(res.data) ? res.data : (res.data as { results?: Session[] }).results ?? []
    const row = list.find((item) => item.id === Number(id))
    if (!row) return { success: false as const, error: { code: COMPUTE_ERRORS.NOT_FOUND, message: 'Réservation ComputeEverywhere introuvable.' } }
    return { success: true as const, data: row }
  }

  async getJob(id: string) {
    return this.request<JobDetail>({ path: `/compute/jobs/${encodeURIComponent(id)}/`, timeoutMs: 20_000 })
  }

  async getJobResults(id: string) {
    return this.request<{ job: Job; artifacts: unknown[] }>({ path: `/compute/jobs/${encodeURIComponent(id)}/results/`, timeoutMs: 20_000 })
  }

  async listJobs() {
    return this.request<Job[]>({ path: '/compute/jobs/', timeoutMs: timeout })
  }

  async submitJob(input: { session_id: number; tool: 'NotebookPython'; input: { code: string; language: 'python' } }) {
    return this.request<Job>({ path: '/compute/jobs/', method: 'POST', body: input, timeoutMs: 20_000 })
  }

  async cancelJob(id: string) {
    return this.request<{ success: boolean }>({ path: `/compute/jobs/${encodeURIComponent(id)}/cancel/`, method: 'POST', body: {} })
  }
}

export const createComputeHttpClient = () => new ComputeHttpClient()

export const computeHttpClient = createComputeHttpClient()
export { ComputeHttpClient }
export type { Options as ComputeRequestOptions, Result as ComputeResponse }
