import type { PickupLine } from './material'
import type { DepotId, JobKind } from './job'

export interface EventLogRecord {
  id: string
  createdAt: string
  kind: JobKind
  depot: DepotId
  items: PickupLine[]
  itemCount: number
  pdfFilename: string
  summaryText: string
}

export interface EventLogEntry extends EventLogRecord {
  pdf: ArrayBuffer
}
