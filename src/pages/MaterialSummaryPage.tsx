import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBrand } from '../brand/BrandProvider'
import { JobContextBanner } from '../components/JobContextBanner'
import { MaterialSelector } from '../components/MaterialSelector'
import { PickupSummary } from '../components/PickupSummary'
import { Layout } from '../components/Layout'
import { materials } from '../data/materials'
import {
  formatPickedMaterialText,
  groupMaterials,
  pickedLines,
  pickedMaterialGroups,
} from '../data/materialSummary'
import { useJobContext } from '../hooks/useJobContext'
import { usePickedMaterials } from '../hooks/usePickedMaterials'
import { saveEventLogEntry } from '../services/eventLog'
import { downloadMaterialSummaryPdf } from '../services/materialExport'
import { jobFilenamePrefix, jobMaterialTitle } from '../types/job'

const catalogGroups = groupMaterials(materials)

export function MaterialSummaryPage() {
  const brand = useBrand()
  const { job } = useJobContext()
  const { quantities, recentIds, setQuantity, clearQuantities } = usePickedMaterials()
  const [creatingPdf, setCreatingPdf] = useState<'selection' | 'catalog' | null>(null)
  const [logNotice, setLogNotice] = useState<string | null>(null)

  const selectedItems = useMemo(() => pickedLines(quantities), [quantities])
  const pickedGroups = useMemo(() => pickedMaterialGroups(quantities), [quantities])
  const hasSelection = selectedItems.length > 0
  const textPath = hasSelection ? `/${brand.id}/text` : `/${brand.id}/text?katalog=1`

  useEffect(() => {
    document.title = 'Materialsammanfattning – Seeklabs'
  }, [])

  if (!job) return null

  const downloadPdf = async (scope: 'selection' | 'catalog') => {
    setCreatingPdf(scope)
    setLogNotice(null)
    try {
      const generatedAt = new Date()
      if (scope === 'selection') {
        const title = jobMaterialTitle(job.kind)
        const file = await downloadMaterialSummaryPdf(pickedGroups, generatedAt, {
          title,
          filenamePrefix: jobFilenamePrefix(job),
          job,
        })
        try {
          await saveEventLogEntry({
            job,
            items: selectedItems,
            pdfFilename: file.filename,
            pdf: file.pdf,
            summaryText: formatPickedMaterialText(selectedItems, job, generatedAt),
            createdAt: generatedAt,
          })
          setLogNotice('PDF:en är sparad i händelseloggen.')
        } catch {
          setLogNotice('PDF:en skapades, men den kunde inte sparas i händelseloggen.')
        }
        return
      }
      await downloadMaterialSummaryPdf(catalogGroups, generatedAt, { job })
    } finally {
      setCreatingPdf(null)
    }
  }

  return (
    <Layout subtitle="Materialsammanfattning" wide>
      <div className="space-y-5">
        <JobContextBanner job={job} />

        <section className="glass-panel-strong p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saferoad-forest">
            Seeklabs
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-saferoad-charcoal">Materialsammanfattning</h1>
          <p className="mt-2 text-sm leading-relaxed text-saferoad-charcoal-soft">
            {hasSelection
              ? 'Texten och PDF:en innehåller det valda materialet. Hela katalogen finns kvar under knapparna.'
              : 'Välj material och antal, eller öppna hela katalogen som text eller PDF.'}
          </p>

          {hasSelection && (
            <div className="mt-4">
              <PickupSummary items={selectedItems} heading="Valt material" />
            </div>
          )}

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link to={textPath} className="glass-btn-primary flex items-center justify-center">
              Visa text
            </Link>
            <button
              type="button"
              className="glass-btn px-4 py-3.5 text-sm font-bold"
              disabled={creatingPdf !== null}
              onClick={() => downloadPdf(hasSelection ? 'selection' : 'catalog')}
            >
              {creatingPdf === 'selection' || (!hasSelection && creatingPdf === 'catalog')
                ? 'Skapar PDF…'
                : 'Ladda ner PDF'}
            </button>
          </div>

          {logNotice && (
            <p className="mt-3 text-sm text-saferoad-forest" role="status">
              {logNotice}{' '}
              <Link to={`/${brand.id}/logg`} className="glass-link">
                Öppna händelseloggen
              </Link>
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              className="glass-link disabled:cursor-not-allowed disabled:opacity-40"
              onClick={clearQuantities}
              disabled={!hasSelection}
            >
              Rensa val
            </button>
            <Link to={`/${brand.id}/logg`} className="glass-link">
              Händelselogg
            </Link>
            {hasSelection && (
              <>
                <Link to={`/${brand.id}/text?katalog=1`} className="glass-link">
                  Hela katalogen som text
                </Link>
                <button
                  type="button"
                  className="glass-link"
                  disabled={creatingPdf !== null}
                  onClick={() => downloadPdf('catalog')}
                >
                  {creatingPdf === 'catalog' ? 'Skapar PDF…' : 'Hela katalogen som PDF'}
                </button>
              </>
            )}
          </div>
        </section>

        <MaterialSelector
          quantities={quantities}
          onQuantityChange={setQuantity}
          recentIds={recentIds}
          heading="Välj material"
        />
      </div>
    </Layout>
  )
}
