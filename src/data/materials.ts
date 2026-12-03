import { getCategoryLabel, getCategoryOrder } from './signCategories'
import { hasSignImage } from './signImages'
import { vagmarken } from './vagmarken'
import type { Material } from '../types/material'

const taCategory = getCategoryLabel('TA')

/** Vägmärken med bild, plus TA-material som inte ingår i vägmärkesförteckningen. */
export const materials: Material[] = [
  ...vagmarken
    .filter((sign) => hasSignImage(sign.id))
    .map((sign) => ({
      id: sign.id,
      code: sign.code,
      name: sign.name,
      unit: sign.unit,
      category: getCategoryLabel(sign.categoryId),
      categoryOrder: getCategoryOrder(sign.categoryId),
    })),
  ...[
    { id: 'ta-balk', code: 'TA-balk', name: 'TA-balk' },
    { id: '100-buffert', code: '100-buffert', name: '100-buffert' },
    { id: 'komplett-buffert', code: 'Komplett', name: 'Komplett buffert' },
    { id: 'trafikbuffert-80-matta', code: 'TB80', name: 'Trafikbuffert 80 med matta' },
  ]
    .filter((item) => hasSignImage(item.id))
    .map((item) => ({
      ...item,
      unit: 'st',
      category: taCategory,
      categoryOrder: getCategoryOrder('TA'),
    })),
]

export function getMaterialById(id: string): Material | undefined {
  return materials.find((material) => material.id === id)
}

export function getMaterialByCode(code: string): Material | undefined {
  return materials.find((material) => material.code === code)
}

/** Skylt som monteras på stolpe. TA-material räknas inte. */
export function countsAsSign(materialId: string): boolean {
  const material = getMaterialById(materialId)
  return material !== undefined && material.category !== taCategory
}
