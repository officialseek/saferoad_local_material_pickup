import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { Layout } from '../components/Layout'
import { useJobContext } from '../hooks/useJobContext'
import { depots, jobKinds, type DepotId, type JobKind } from '../types/job'

export function JobSetupPage() {
  const brand = useBrand()
  const navigate = useNavigate()
  const { saveJob } = useJobContext()
  const [kind, setKind] = useState<JobKind | null>(null)

  useEffect(() => {
    document.title = 'Välj uppdrag – Seeklabs'
  }, [])

  const chooseKind = (next: JobKind) => {
    setKind(next)
  }

  const chooseDepot = (depot: DepotId) => {
    if (!kind) return
    saveJob({ kind, depot })
    navigate(`/${brand.id}/material`)
  }

  return (
    <Layout subtitle="Nytt uppdrag">
      <div className="space-y-5">
        <section className="glass-panel-strong p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saferoad-forest">
            Seeklabs
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-saferoad-charcoal">
            {kind ? 'Vilken depå?' : 'Vad gäller det?'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-saferoad-charcoal-soft">
            {kind
              ? 'Välj depå. Valet följer med i materialsammanfattningen, PDF:en och händelseloggen.'
              : 'Börja med att välja Retur eller Avhämtning.'}
          </p>
        </section>

        {!kind ? (
          <div className="grid gap-3">
            {jobKinds.map((option) => (
              <button
                key={option.id}
                type="button"
                className="glass-panel-strong p-5 text-left transition hover:bg-white/70 active:scale-[0.99]"
                onClick={() => chooseKind(option.id)}
              >
                <p className="text-xl font-semibold text-saferoad-charcoal">{option.label}</p>
                <p className="mt-1 text-sm text-saferoad-charcoal-soft">{option.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="glass-panel-accent px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-saferoad-forest">
                Vald kategori
              </p>
              <p className="mt-1 text-base font-semibold text-saferoad-charcoal">
                {jobKinds.find((option) => option.id === kind)?.label}
              </p>
            </div>

            <div className="grid gap-3">
              {depots.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="glass-panel-strong p-5 text-left transition hover:bg-white/70 active:scale-[0.99]"
                  onClick={() => chooseDepot(option.id)}
                >
                  <p className="text-xl font-semibold text-saferoad-charcoal">{option.label}?</p>
                  <p className="mt-1 text-sm text-saferoad-charcoal-soft">{option.description}</p>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="glass-link text-sm"
              onClick={() => setKind(null)}
            >
              Byt kategori
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link to={`/${brand.id}/logg`} className="glass-link">
            Händelselogg
          </Link>
          <Link to="/" className="glass-link">
            Till startsidan
          </Link>
        </div>
      </div>
    </Layout>
  )
}
