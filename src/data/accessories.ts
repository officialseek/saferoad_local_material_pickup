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

const pinnedIds = new Set(pinnedAccessories.map((item) => item.id))

export function isPinnedAccessory(id: string): boolean {
  return pinnedIds.has(id)
}
