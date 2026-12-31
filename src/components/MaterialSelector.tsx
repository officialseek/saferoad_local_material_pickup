import { useEffect, useMemo, useState } from 'react'
import {
  catalogAccessories,
  isPinnedAccessory,
  packageAccessories,
  pinnedAccessories,
} from '../data/accessories'
import {
  featuredCategoryLabel,
  featuredCategoryOrder,
  featuredSignCodes,
} from '../data/featuredSigns'
import { materials } from '../data/materials'
import { MaterialCard } from './MaterialCard'

const PAGE_SIZE = 24

interface MaterialSelectorProps {
  quantities: Record<string, number>
  onQuantityChange: (materialId: string, quantity: number) => void
  recentIds?: string[]
  heading?: string
}

interface CategoryGroup {
  category: string
  categoryOrder: number
  items: typeof materials
  selectedCount: number
  detail?: string
  note?: string
}

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase()
}

function itemCountLabel(category: string, count: number): string {
  const noun =
    category === 'TA-Material'
      ? count === 1
        ? 'artikel'
        : 'artiklar'
      : category === 'Paket'
        ? 'paket'
        : count === 1
          ? 'märke'
          : 'märken'
  return `${count} ${noun}`
}

function matchesSearch(material: (typeof materials)[number], query: string): boolean {
  if (!query) return true
  return (
    material.code.toLowerCase().includes(query) ||
    material.name.toLowerCase().includes(query)
  )
}

function findRecentMaterial(id: string): (typeof materials)[number] | undefined {
  return (
    materials.find((material) => material.id === id) ??
    catalogAccessories.find((material) => material.id === id)
  )
}

function CategorySection({
  group,
  defaultOpen,
  featured = false,
  forceOpen = false,
  quantities,
  onQuantityChange,
}: {
  group: CategoryGroup
  defaultOpen: boolean
  featured?: boolean
  forceOpen?: boolean
  quantities: Record<string, number>
  onQuantityChange: (materialId: string, quantity: number) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    if (forceOpen) setOpen(true)
  }, [forceOpen])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [group.category])

  const visibleItems = group.items.slice(0, visibleCount)
  const remainingCount = group.items.length - visibleItems.length

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className={featured ? 'group glass-panel-accent' : 'group glass-panel'}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 marker:content-none">
        <div className="min-w-0 text-left">
          <p className="text-sm font-semibold text-saferoad-charcoal">{group.category}</p>
          <p className="text-xs text-saferoad-charcoal-soft">
            {group.detail ?? itemCountLabel(group.category, group.items.length)}
            {group.selectedCount > 0 &&
              ` · ${group.selectedCount} ${group.selectedCount === 1 ? 'vald' : 'valda'}`}
          </p>
        </div>
        <span className="shrink-0 text-saferoad-charcoal-soft transition group-open:rotate-180">
          ▾
        </span>
      </summary>

      {open && (
        <div className="border-t border-white/35 px-3 py-3">
          {group.note && (
            <p className="mb-3 text-xs leading-relaxed text-saferoad-charcoal-soft">{group.note}</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {visibleItems.map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                quantity={quantities[material.id] ?? 0}
                onQuantityChange={(qty) => onQuantityChange(material.id, qty)}
              />
            ))}
          </div>

          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="glass-btn mt-3 w-full py-2.5 text-sm font-medium"
            >
              Visa fler ({remainingCount} kvar)
            </button>
          )}
        </div>
      )}
    </details>
  )
}

export function MaterialSelector({
  quantities,
  onQuantityChange,
  recentIds,
  heading = 'Vad har hämtats?',
}: MaterialSelectorProps) {
  const [search, setSearch] = useState('')
  const query = normalizeSearch(search)
  const showRecent = recentIds !== undefined

  const recentGroup = useMemo<CategoryGroup | null>(() => {
    if (!recentIds) return null

    const pinned = pinnedAccessories.filter((material) => matchesSearch(material, query))
    const recentItems = recentIds
      .filter((id) => !isPinnedAccessory(id))
      .map((id) => findRecentMaterial(id))
      .filter((material): material is (typeof materials)[number] => Boolean(material))
      .filter((material) => matchesSearch(material, query))
    const selectedPackageAccessories = packageAccessories.filter(
      (material) =>
        (quantities[material.id] ?? 0) > 0 &&
        matchesSearch(material, query) &&
        !recentItems.some((item) => item.id === material.id),
    )
    const items = [...pinned, ...selectedPackageAccessories, ...recentItems]

    if (items.length === 0) return null

    return {
      category: 'Senast valda',
      categoryOrder: -1,
      items,
      selectedCount: items.filter((material) => (quantities[material.id] ?? 0) > 0).length,
      detail: '1 m stolpe och Uni-fot ligger fast',
      note: query
        ? undefined
        : 'Varje vald skylt lägger automatiskt till 1 m stolpe och en Uni-fot. Paket lägger till det material som ingår.',
    }
  }, [quantities, query, recentIds])

  const featuredGroup = useMemo<CategoryGroup | null>(() => {
    const items = featuredSignCodes
      .map((code) => materials.find((material) => material.code === code))
      .filter((material): material is (typeof materials)[number] => Boolean(material))
      .filter((material) => matchesSearch(material, query))

    if (items.length === 0) return null

    const selectedCount = items.filter((material) => (quantities[material.id] ?? 0) > 0).length

    return {
      category: featuredCategoryLabel,
      categoryOrder: featuredCategoryOrder,
      items,
      selectedCount,
    }
  }, [quantities, query])

  const featuredIds = useMemo(
    () => new Set(featuredGroup?.items.map((material) => material.id) ?? []),
    [featuredGroup],
  )

  const groups = useMemo<CategoryGroup[]>(() => {
    const map = new Map<string, CategoryGroup>()

    for (const material of materials) {
      if (featuredIds.has(material.id)) continue
      if (!matchesSearch(material, query)) continue

      const existing = map.get(material.category)
      const quantity = quantities[material.id] ?? 0

      if (existing) {
        existing.items.push(material)
        if (quantity > 0) existing.selectedCount += 1
      } else {
        map.set(material.category, {
          category: material.category,
          categoryOrder: material.categoryOrder,
          items: [material],
          selectedCount: quantity > 0 ? 1 : 0,
        })
      }
    }

    return [...map.values()].sort((a, b) => a.categoryOrder - b.categoryOrder)
  }, [featuredIds, quantities, query])

  const totalSelected = useMemo(
    () =>
      Object.entries(quantities).filter(([id, qty]) => qty > 0 && !isPinnedAccessory(id)).length,
    [quantities],
  )

  const hasResults = recentGroup !== null || featuredGroup !== null || groups.length > 0

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-saferoad-charcoal">{heading}</h2>
        <p className="mt-1 text-sm text-saferoad-charcoal-soft">
          {showRecent
            ? 'Börja med senast valda eller sök i hela katalogen.'
            : 'Börja med vanligaste skyltar eller sök i hela katalogen.'}
        </p>
      </div>

      <label className="block">
        <span className="sr-only">Sök material</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Sök på kod eller namn, t.ex. A20 eller vägarbete"
          className="glass-input"
        />
      </label>

      {totalSelected > 0 && (
        <p className="glass-panel inline-block px-3 py-1.5 text-sm font-medium text-saferoad-forest">
          {totalSelected} {totalSelected === 1 ? 'vald' : 'valda'}
        </p>
      )}

      {!hasResults ? (
        <p className="glass-panel border-dashed p-6 text-center text-sm text-saferoad-charcoal-soft">
          Inget material matchar sökningen.
        </p>
      ) : (
        <div className="space-y-3">
          {showRecent && !recentGroup && query.length === 0 && (
            <div className="glass-panel-accent p-4">
              <p className="text-sm font-semibold text-saferoad-charcoal">Senast valda</p>
              <p className="mt-1 text-sm text-saferoad-charcoal-soft">
                Skyltar du väljer sparas här, så nästa sammanställning går snabbare.
              </p>
            </div>
          )}

          {recentGroup && (
            <CategorySection
              group={recentGroup}
              defaultOpen={query.length === 0 || recentGroup.selectedCount > 0}
              featured
              forceOpen={query.length > 0}
              quantities={quantities}
              onQuantityChange={onQuantityChange}
            />
          )}

          {featuredGroup && (
            <CategorySection
              group={featuredGroup}
              defaultOpen={query.length === 0 || featuredGroup.selectedCount > 0}
              featured
              forceOpen={query.length > 0}
              quantities={quantities}
              onQuantityChange={onQuantityChange}
            />
          )}

          {groups.map((group) => (
            <CategorySection
              key={group.category}
              group={group}
              defaultOpen={query.length > 0 || group.selectedCount > 0}
              forceOpen={query.length > 0}
              quantities={quantities}
              onQuantityChange={onQuantityChange}
            />
          ))}
        </div>
      )}
    </section>
  )
}
