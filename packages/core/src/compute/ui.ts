import type { ComputeJob } from './contract'
import { ComputeError, COMPUTE_ERRORS } from './contract'
import { createComputeHttpClient, type ComputeHttpClient } from './transport'

export interface JobUpdate {
  job?: ComputeJob
  logs?: string[]
  result?: unknown
}

export interface UiSubscription {
  unsubscribe: () => void
}

class ComputeUiClient {
  private client: ComputeHttpClient
  private timers = new Map<string, ReturnType<typeof setTimeout>>()
  private stopped = new Set<string>()
  private inflight = new Set<string>()

  constructor() {
    this.client = createComputeHttpClient()
  }

  subscribeToJob(jobId: string, onUpdate: (update: JobUpdate) => void): UiSubscription {
    if (this.timers.has(jobId) || this.inflight.has(jobId)) throw new ComputeError(COMPUTE_ERRORS.INTERNAL_ERROR, `Abonnement déjà actif: ${jobId}`)
    this.stopped.delete(jobId)
    this.inflight.add(jobId)
    const token = process.env.COMPUTEEVERYWHERE_API_TOKEN
    if (!token) {
      this.inflight.delete(jobId)
      throw new ComputeError(COMPUTE_ERRORS.NOT_CONFIGURED, 'COMPUTEEVERYWHERE_API_TOKEN est requis pour suivre un job.')
    }

    const poll = async () => {
      if (this.stopped.has(jobId)) return
      this.inflight.add(jobId)
      await this.client.initialize(token)
      const res = await this.client.getJob(jobId)
      if (!res.success) {
        onUpdate({ logs: [`Erreur job ${jobId}: ${res.error.message}`] })
        this.inflight.delete(jobId)
        this.unsubscribe(jobId)
        return
      }
      const job = res.data.job
      onUpdate({ job: job as ComputeJob, logs: res.data.logs, result: job.output })
      if (['completed', 'failed', 'cancelled'].includes(job.status)) {
        this.inflight.delete(jobId)
        this.unsubscribe(jobId)
        return
      }
      this.inflight.delete(jobId)
      if (!this.stopped.has(jobId)) this.timers.set(jobId, setTimeout(() => void poll(), 2000))
    }

    void poll().catch((err) => {
      this.inflight.delete(jobId)
      onUpdate({ logs: [err instanceof Error ? err.message : 'Erreur de suivi du job.'] })
      this.unsubscribe(jobId)
    })
    return { unsubscribe: () => this.unsubscribe(jobId) }
  }

  unsubscribe(jobId: string) {
    this.stopped.add(jobId)
    const timer = this.timers.get(jobId)
    if (timer) clearTimeout(timer)
    this.timers.delete(jobId)
    this.inflight.delete(jobId)
  }

  unsubscribeAll() {
    this.timers.forEach((timer) => clearTimeout(timer))
    this.timers.clear()
    this.inflight.clear()
    this.stopped.clear()
  }
}

export const computeUiClient = new ComputeUiClient()
export { ComputeUiClient }
