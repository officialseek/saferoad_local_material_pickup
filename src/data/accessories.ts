import type { Material } from '../types/material'

/** Tillbehör som alltid ligger först i Senast valda. */
export const pinnedAccessories: Material[] = [
  {
    id: '1m_alu',
    code: '1M',
    name: '1 m stolpe',
    unit: 'st',
    category: 'Tillbehör',
    categoryOrder: 0,
  },
  {
    id: 'uni-fot',
    code: 'UNI',
    name: 'Uni-fot',
    unit: 'st',
    category: 'Tillbehör',
    categoryOrder: 0,
  },
]

/** Tillbehör som bara ingår i vissa paket, t.ex. 2 m stolpe och rödlykta. */
export const packageAccessories: Material[] = [
  {
    id: '2m_alu',
    code: '2M',
    name: '2 m stolpe',
    unit: 'st',
    category: 'Tillbehör',
    categoryOrder: 0,
  },
  {
    id: 'rödlykta',
    code: 'Rödlykta',
    name: 'Rödlykta',
    unit: 'st',
    category: 'Tillbehör',
    categoryOrder: 0,
  },
]

export const catalogAccessories: Material[] = [...pinnedAccessories, ...packageAccessories]

const pinnedIds = new Set(pinnedAccessories.map((item) => item.id))

export function isPinnedAccessory(id: string): boolean {
  return pinnedIds.has(id)
}
