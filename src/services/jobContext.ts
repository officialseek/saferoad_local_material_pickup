import { isDepotId, isJobKind, type JobContext } from '../types/job'

const JOB_KEY = 'seeklabs.jobContext'

export function readJobContext(): JobContext | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(JOB_KEY) ?? 'null') as unknown
    if (!parsed || typeof parsed !== 'object') return null

    const kind = 'kind' in parsed ? parsed.kind : undefined
    const depot = 'depot' in parsed ? parsed.depot : undefined
    if (!isJobKind(kind) || !isDepotId(depot)) return null

    return { kind, depot }
  } catch {
    return null
  }
}

export function writeJobContext(job: JobContext): void {
  sessionStorage.setItem(JOB_KEY, JSON.stringify(job))
}

export function clearJobContext(): void {
  sessionStorage.removeItem(JOB_KEY)
}
