import { useCallback, useState } from 'react'
import { readJobContext, writeJobContext } from '../services/jobContext'
import type { JobContext } from '../types/job'

export function useJobContext() {
  const [job, setJob] = useState<JobContext | null>(readJobContext)

  const saveJob = useCallback((next: JobContext) => {
    writeJobContext(next)
    setJob(next)
  }, [])

  return { job, saveJob }
}
