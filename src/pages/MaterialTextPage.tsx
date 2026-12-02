import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Layout } from '../components/Layout'
import { useBrand } from '../brand/BrandProvider'
import { materials } from '../data/materials'
import {
  formatMaterialSummaryText,
  groupMaterials,
  pickedMaterialGroups,
} from '../data/materialSummary'
import { usePickedMaterials } from '../hooks/usePickedMaterials'

const catalogGroups = groupMaterials(materials)

export function MaterialTextPage() {
  const brand = useBrand()
  const [searchParams] = useSearchParams()
  const catalogOnly = searchParams.get('katalog') === '1'
  const { quantities } = usePickedMaterials()
  const [copied, setCopied] = useState(false)

  const text = useMemo(() => {
    const picked = pickedMaterialGroups(quantities)
    if (!catalogOnly && picked.length > 0) {
      return formatMaterialSummaryText(picked, new Date(), 'Seeklabs – Inplockat material')
    }
    return formatMaterialSummaryText(catalogGroups)
  }, [catalogOnly, quantities])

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

  return (
    <Layout subtitle="Text" wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/${brand.id}`} className="glass-link text-sm">
            Tillbaka
          </Link>
          <button type="button" className="glass-btn-primary px-4 py-2.5" onClick={copyText}>
            {copied ? 'Kopierad' : 'Kopiera text'}
          </button>
        </div>

        <textarea
          id="material-text"
          readOnly
          value={text}
          className="glass-panel-strong min-h-80 w-full resize-y p-4 font-mono text-sm leading-relaxed text-saferoad-charcoal"
          aria-label="Materialsammanfattning som text"
        />
      </div>
    </Layout>
  )
}
