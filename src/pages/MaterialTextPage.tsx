import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { JobContextBanner } from '../components/JobContextBanner'
import { Layout } from '../components/Layout'
import { useBrand } from '../brand/BrandProvider'
import { materials } from '../data/materials'
import {
  formatMaterialSummaryText,
  formatPickedMaterialText,
  groupMaterials,
  pickedLines,
} from '../data/materialSummary'
import { useJobContext } from '../hooks/useJobContext'
import { usePickedMaterials } from '../hooks/usePickedMaterials'
import { jobMaterialTitle } from '../types/job'

const catalogGroups = groupMaterials(materials)

export function MaterialTextPage() {
  const brand = useBrand()
  const { job } = useJobContext()
  const [searchParams] = useSearchParams()
  const catalogOnly = searchParams.get('katalog') === '1'
  const { quantities } = usePickedMaterials()
  const [copied, setCopied] = useState(false)

  const picked = useMemo(() => pickedLines(quantities), [quantities])
  const showingCatalog = catalogOnly || picked.length === 0
  const heading = showingCatalog ? 'Hela katalogen' : job ? jobMaterialTitle(job.kind) : 'Valt material'
  const generatedAt = useMemo(() => new Date(), [])

  const text = useMemo(() => {
    if (!job) return ''
    if (!showingCatalog) return formatPickedMaterialText(picked, job, generatedAt)
    return formatMaterialSummaryText(catalogGroups, generatedAt, 'Seeklabs – Materialsammanfattning', job)
  }, [generatedAt, job, picked, showingCatalog])

  useEffect(() => {
    document.title = `${heading} – Seeklabs`
  }, [heading])

  const copyText = async () => {
    const area = document.querySelector<HTMLTextAreaElement>('#material-text')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      area?.focus()
      area?.select()
    }
  }

  if (!job) return null

  return (
    <Layout subtitle={heading} wide>
      <div className="space-y-4">
        <JobContextBanner job={job} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/${brand.id}/material`} className="glass-link text-sm">
            Tillbaka till sammanfattningen
          </Link>
          <button type="button" className="glass-btn-primary px-4 py-2.5" onClick={copyText}>
            {copied ? 'Kopierad' : 'Kopiera text'}
          </button>
        </div>

        <h1 id="material-text-heading" className="text-2xl font-semibold text-saferoad-charcoal">
          {heading}
        </h1>
        <textarea
          id="material-text"
          readOnly
          value={text}
          aria-labelledby="material-text-heading"
          className="glass-panel-strong min-h-80 w-full resize-y p-4 font-mono text-sm leading-relaxed text-saferoad-charcoal"
        />
      </div>
    </Layout>
  )
}
