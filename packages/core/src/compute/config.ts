import { ComputeError, COMPUTE_ERRORS, type ComputeEverywhereSession } from './contract'
import { computeHttpClient } from './transport'

export interface ComputeConfig {
  maxConcurrency?: number
  maxMemory?: number
  maxTimeout?: number
}

const token = () => process.env.COMPUTEEVERYWHERE_API_TOKEN

class ComputeConfigClient {
  async getSession(id: string): Promise<ComputeEverywhereSession> {
    const key = token()
    if (!key) throw new ComputeError(COMPUTE_ERRORS.NOT_CONFIGURED, 'COMPUTEEVERYWHERE_API_TOKEN est requis.')
    await computeHttpClient.initialize(key)
    const res = await computeHttpClient.getRenterSession(id)
    if (!res.success) throw new ComputeError(res.error.code, res.error.message, res.error.details)
    return res.data
  }

  validateConfig(cfg: ComputeConfig) {
    if (cfg.maxConcurrency !== undefined && cfg.maxConcurrency <= 0) throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'maxConcurrency doit être > 0')
    if (cfg.maxMemory !== undefined && cfg.maxMemory <= 0) throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'maxMemory doit être > 0')
    if (cfg.maxTimeout !== undefined && cfg.maxTimeout <= 0) throw new ComputeError(COMPUTE_ERRORS.INVALID_INPUT, 'maxTimeout doit être > 0')
    return true
  }
}

export const computeConfigClient = new ComputeConfigClient()
export { ComputeConfigClient }
