import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { Layout } from '../components/Layout'
import { PickupSummary } from '../components/PickupSummary'
import { formatSummaryDate, formatSummaryTime } from '../data/materialSummary'
import { getEventLogEntry } from '../services/eventLog'
import { downloadBlob } from '../services/materialExport'
import type { EventLogEntry } from '../types/eventLog'
import { depotLabel, jobKindLabel, jobMaterialTitle } from '../types/job'

export function EventLogDetailPage() {
  const brand = useBrand()
  const { eventId } = useParams<{ eventId: string }>()
  const [entry, setEntry] = useState<EventLogEntry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    document.title = 'Händelse – Seeklabs'
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!eventId) {
      setLoading(false)
      setError('Händelsen saknas.')
      return
    }

    getEventLogEntry(eventId)
      .then((record) => {
        if (cancelled) return
        if (!record) {
          setError('Händelsen hittades inte.')
          return
        }
        setEntry(record)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Händelsen kunde inte läsas.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [eventId])

  const downloadPdf = () => {
    if (!entry) return
    downloadBlob(entry.pdfFilename, new Blob([entry.pdf], { type: 'application/pdf' }))
  }

  const copyText = async () => {
    if (!entry) return
    try {
      await navigator.clipboard.writeText(entry.summaryText)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const createdAt = entry ? new Date(entry.createdAt) : null

  return (
    <Layout subtitle="Händelse" wide>
      <div className="space-y-4">
        <Link to={`/${brand.id}/logg`} className="glass-link text-sm">
          Tillbaka till händelseloggen
        </Link>

        {loading && (
          <p className="glass-panel p-5 text-sm text-saferoad-charcoal-soft">Läser händelsen…</p>
        )}

        {error && (
          <p className="glass-panel border-saferoad-orange/35 bg-saferoad-orange/12 p-5 text-sm" role="alert">
            {error}
          </p>
        )}

        {entry && createdAt && (
          <>
            <section className="glass-panel-strong p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saferoad-forest">
                Sparad händelse
              </p>
              <h1 className="mt-2 text-2xl font-semibold text-saferoad-charcoal">
                {jobKindLabel(entry.kind)}
              </h1>
              <p className="mt-2 text-lg font-semibold text-saferoad-charcoal">
                {depotLabel(entry.depot)}
              </p>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="glass-inset px-3 py-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-saferoad-forest">
                    Datum
                  </dt>
                  <dd className="mt-1 text-saferoad-charcoal">{formatSummaryDate(createdAt)}</dd>
                </div>
                <div className="glass-inset px-3 py-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-saferoad-forest">
                    Tid
                  </dt>
                  <dd className="mt-1 text-saferoad-charcoal">{formatSummaryTime(createdAt)}</dd>
                </div>
                <div className="glass-inset px-3 py-2 sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-saferoad-forest">
                    PDF
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-saferoad-charcoal">
                    {entry.pdfFilename}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <button type="button" className="glass-btn-primary" onClick={downloadPdf}>
                  Ladda ner PDF
                </button>
                <button
                  type="button"
                  className="glass-btn px-4 py-3.5 text-sm font-bold"
                  onClick={copyText}
                >
                  {copied ? 'Kopierad' : 'Kopiera text'}
                </button>
              </div>
            </section>

            <PickupSummary items={entry.items} heading={jobMaterialTitle(entry.kind)} />

            <textarea
              readOnly
              value={entry.summaryText}
              aria-label="Sparad text"
              className="glass-panel-strong min-h-48 w-full resize-y p-4 font-mono text-sm leading-relaxed text-saferoad-charcoal"
            />
          </>
        )}
      </div>
    </Layout>
  )
}
