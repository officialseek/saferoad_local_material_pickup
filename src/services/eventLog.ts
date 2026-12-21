import type { EventLogEntry, EventLogRecord } from '../types/eventLog'
import type { PickupLine } from '../types/material'
import type { JobContext } from '../types/job'

const DB_NAME = 'seeklabs-event-log'
const DB_VERSION = 1
const EVENT_STORE = 'events'
const PDF_STORE = 'pdfs'

interface PdfRecord {
  id: string
  bytes: ArrayBuffer
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(EVENT_STORE)) {
        db.createObjectStore(EVENT_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(PDF_STORE)) {
        db.createObjectStore(PDF_STORE, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Kunde inte öppna händelseloggen.'))
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Händelseloggen kunde inte läsas.'))
  })
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Händelseloggen kunde inte sparas.'))
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Händelseloggen avbröts.'))
  })
}

function isEventLogRecord(value: unknown): value is EventLogRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<EventLogRecord>
  return (
    typeof record.id === 'string' &&
    typeof record.createdAt === 'string' &&
    (record.kind === 'retur' || record.kind === 'avhamtning') &&
    (record.depot === 'lund' || record.depot === 'malmo') &&
    Array.isArray(record.items) &&
    typeof record.itemCount === 'number' &&
    typeof record.pdfFilename === 'string' &&
    typeof record.summaryText === 'string'
  )
}

export async function listEventLog(): Promise<EventLogRecord[]> {
  const db = await openDatabase()
  try {
    const records = await requestToPromise(
      db.transaction(EVENT_STORE, 'readonly').objectStore(EVENT_STORE).getAll(),
    )
    return records.filter(isEventLogRecord).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  } finally {
    db.close()
  }
}

export async function getEventLogEntry(id: string): Promise<EventLogEntry | null> {
  const db = await openDatabase()
  try {
    const transaction = db.transaction([EVENT_STORE, PDF_STORE], 'readonly')
    const [record, pdf] = await Promise.all([
      requestToPromise(transaction.objectStore(EVENT_STORE).get(id)),
      requestToPromise(transaction.objectStore(PDF_STORE).get(id)),
    ])

    if (!isEventLogRecord(record) || !pdf || typeof pdf !== 'object' || !('bytes' in pdf)) {
      return null
    }

    const bytes = (pdf as PdfRecord).bytes
    if (!(bytes instanceof ArrayBuffer)) return null

    return { ...record, pdf: bytes }
  } finally {
    db.close()
  }
}

export async function saveEventLogEntry(input: {
  job: JobContext
  items: PickupLine[]
  pdfFilename: string
  pdf: Uint8Array
  summaryText: string
  createdAt?: Date
}): Promise<EventLogRecord> {
  const createdAt = input.createdAt ?? new Date()
  const record: EventLogRecord = {
    id: crypto.randomUUID(),
    createdAt: createdAt.toISOString(),
    kind: input.job.kind,
    depot: input.job.depot,
    items: input.items,
    itemCount: input.items.reduce((total, item) => total + item.quantity, 0),
    pdfFilename: input.pdfFilename,
    summaryText: input.summaryText,
  }

  const pdfBytes = new ArrayBuffer(input.pdf.byteLength)
  new Uint8Array(pdfBytes).set(input.pdf)

  const db = await openDatabase()
  try {
    const transaction = db.transaction([EVENT_STORE, PDF_STORE], 'readwrite')
    transaction.objectStore(EVENT_STORE).put(record)
    transaction.objectStore(PDF_STORE).put({ id: record.id, bytes: pdfBytes } satisfies PdfRecord)
    await transactionDone(transaction)
    return record
  } finally {
    db.close()
  }
}
