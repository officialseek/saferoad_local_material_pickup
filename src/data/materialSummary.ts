import { catalogAccessories } from './accessories'
import { materials } from './materials'
import { depotLabel, jobKindLabel, type JobContext } from '../types/job'
import type { Material, PickupLine } from '../types/material'

export interface MaterialGroup {
  category: string
  categoryOrder: number
  items: Material[]
}

export function groupMaterials(items: Material[]): MaterialGroup[] {
  const groups = new Map<string, MaterialGroup>()

  for (const item of items) {
    const existing = groups.get(item.category)
    if (existing) {
      existing.items.push(item)
    } else {
      groups.set(item.category, {
        category: item.category,
        categoryOrder: item.categoryOrder,
        items: [item],
      })
    }
  }

  return [...groups.values()]
    .sort((a, b) => a.categoryOrder - b.categoryOrder)
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => a.code.localeCompare(b.code, 'sv', { numeric: true })),
    }))
}

function pickableMaterials(): Material[] {
  return [...catalogAccessories, ...materials]
}

export function pickedLines(quantities: Record<string, number>): PickupLine[] {
  return pickableMaterials()
    .filter((material) => (quantities[material.id] ?? 0) > 0)
    .sort(
      (a, b) =>
        a.categoryOrder - b.categoryOrder || a.code.localeCompare(b.code, 'sv', { numeric: true }),
    )
    .map((material) => ({
      materialId: material.id,
      materialCode: material.code,
      materialName: material.name,
      unit: material.unit,
      quantity: quantities[material.id],
    }))
}

export function pickedMaterialGroups(quantities: Record<string, number>): MaterialGroup[] {
  const picked = pickableMaterials()
    .filter((material) => (quantities[material.id] ?? 0) > 0)
    .map((material) => ({
      ...material,
      name: `${material.name} · ${quantities[material.id]} ${material.unit}`,
    }))

  return groupMaterials(picked)
}

export function countMaterials(groups: MaterialGroup[]): number {
  return groups.reduce((total, group) => total + group.items.length, 0)
}

export function formatJobHeader(job: JobContext, generatedAt = new Date()): string[] {
  return [
    jobKindLabel(job.kind),
    depotLabel(job.depot),
    `${formatSummaryDate(generatedAt)} ${formatSummaryTime(generatedAt)}`,
  ]
}

/** Färdig text för valt material: bara antal och förkortning. */
export function formatPickedMaterialText(
  lines: PickupLine[],
  job?: JobContext,
  generatedAt = new Date(),
): string {
  const body = lines.map((line) => `${line.quantity}x - ${line.materialCode}`).join('\n')
  if (!job) return body
  return [...formatJobHeader(job, generatedAt), '', body].join('\n')
}

export function formatSummaryDate(date: Date): string {
  return date.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatSummaryTime(date: Date): string {
  return date.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
}

export function formatSummaryDateTime(date: Date): string {
  return `${formatSummaryDate(date)}, ${formatSummaryTime(date)}`
}

export function formatMaterialSummaryText(
  groups: MaterialGroup[],
  generatedAt = new Date(),
  heading = 'Seeklabs – Materialsammanfattning',
  job?: JobContext,
): string {
  const total = countMaterials(groups)
  const lines = [
    heading,
    ...(job ? formatJobHeader(job, generatedAt) : [formatSummaryDateTime(generatedAt)]),
    total === 1 ? '1 vägmärke' : `${total} vägmärken`,
    '',
  ]

  for (const group of groups) {
    lines.push(group.category)
    for (const item of group.items) {
      lines.push(`${item.code}\t${item.name}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

export function filterMaterialGroups(groups: MaterialGroup[], query: string): MaterialGroup[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return groups

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.code.toLowerCase().includes(normalized) ||
          item.name.toLowerCase().includes(normalized) ||
          group.category.toLowerCase().includes(normalized),
      ),
    }))
    .filter((group) => group.items.length > 0)
}
