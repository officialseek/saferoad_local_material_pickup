import { Link } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { depotLabel, jobKindLabel, type JobContext } from '../types/job'

export function JobContextBanner({ job }: { job: JobContext }) {
  const brand = useBrand()

  return (
    <div className="glass-panel-accent flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-saferoad-forest">
          Aktuellt uppdrag
        </p>
        <p className="mt-1 text-base font-semibold text-saferoad-charcoal">
          {jobKindLabel(job.kind)}
          <span className="mx-2 text-saferoad-charcoal-soft">·</span>
          {depotLabel(job.depot)}
        </p>
      </div>
      <Link to={`/${brand.id}`} className="glass-link text-sm">
        Ändra val
      </Link>
    </div>
  )
}
