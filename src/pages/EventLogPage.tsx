import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { Layout } from '../components/Layout'
import { formatSummaryDate, formatSummaryTime } from '../data/materialSummary'
import { listEventLog } from '../services/eventLog'
import type { EventLogRecord } from '../types/eventLog'
import { depotLabel, jobKindLabel } from '../types/job'

export function EventLogPage() {
  const brand = useBrand()
  const [events, setEvents] = useState<EventLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Händelselogg – Seeklabs'
  }, [])

  useEffect(() => {
    let cancelled = false

    listEventLog()
      .then((records) => {
        if (!cancelled) setEvents(records)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Händelseloggen kunde inte läsas.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Layout subtitle="Händelselogg" wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/${brand.id}`} className="glass-link text-sm">
            Tillbaka till uppdraget
          </Link>
        </div>

        <section className="glass-panel-strong p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saferoad-forest">
            Seeklabs
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-saferoad-charcoal">Händelselogg</h1>
          <p className="mt-2 text-sm leading-relaxed text-saferoad-charcoal-soft">
            Här sparas varje skapad PDF med datum, tid, kategori, depå och material. Öppna en rad för
            att titta på uppgifterna och ladda ner samma PDF igen.
          </p>
        </section>

        {loading && (
          <p className="glass-panel p-5 text-sm text-saferoad-charcoal-soft">Läser händelseloggen…</p>
        )}

        {error && (
          <p className="glass-panel border-saferoad-orange/35 bg-saferoad-orange/12 p-5 text-sm" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && events.length === 0 && (
          <p className="glass-panel border-dashed p-6 text-center text-sm text-saferoad-charcoal-soft">
            Inga händelser ännu. När du laddar ner en PDF med valt material sparas den här.
          </p>
        )}

        {events.length > 0 && (
          <ul className="space-y-3">
            {events.map((event) => {
              const createdAt = new Date(event.createdAt)
              return (
                <li key={event.id}>
                  <Link
                    to={`/${brand.id}/logg/${event.id}`}
                    className="glass-panel-strong block p-4 transition hover:bg-white/70"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-base font-semibold text-saferoad-charcoal">
                          {jobKindLabel(event.kind)}
                          <span className="mx-2 text-saferoad-charcoal-soft">·</span>
                          {depotLabel(event.depot)}
                        </p>
                        <p className="mt-1 text-sm text-saferoad-charcoal-soft">
                          {formatSummaryDate(createdAt)} · {formatSummaryTime(createdAt)}
                        </p>
                      </div>
                      <p className="text-sm font-medium text-saferoad-forest">
                        {event.items.length} {event.items.length === 1 ? 'rad' : 'rader'}
                      </p>
                    </div>
                    <p className="mt-2 truncate font-mono text-xs text-saferoad-charcoal-soft">
                      {event.pdfFilename}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Layout>
  )
}
