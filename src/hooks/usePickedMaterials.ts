import { useCallback, useEffect, useRef, useState } from 'react'
import { isPinnedAccessory, pinnedAccessories } from '../data/accessories'
import { countsAsSign, materials } from '../data/materials'

const RECENT_KEY = 'seeklabs.recentMaterialIds'
const QUANTITY_KEY = 'seeklabs.pickedQuantities'
const MAX_RECENT = 16

const knownIds = new Set([
  ...materials.map((material) => material.id),
  ...pinnedAccessories.map((material) => material.id),
])

function readRecentIds(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((id): id is string => typeof id === 'string' && knownIds.has(id) && !isPinnedAccessory(id))
      .slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

function readQuantities(): Record<string, number> {
  try {
    const parsed = JSON.parse(localStorage.getItem(QUANTITY_KEY) ?? '{}') as unknown
    if (!parsed || typeof parsed !== 'object') return {}

    const quantities: Record<string, number> = {}
    for (const [rawId, value] of Object.entries(parsed)) {
      const id = rawId === 'stolpe-1m' ? '1m_alu' : rawId
      if (!knownIds.has(id) || typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        continue
      }
      quantities[id] = Math.floor(value)
    }
    return quantities
  } catch {
    return {}
  }
}

function writeQuantity(target: Record<string, number>, materialId: string, quantity: number) {
  if (quantity <= 0) {
    delete target[materialId]
    return
  }
  target[materialId] = quantity
}

function rememberId(ids: string[], materialId: string): string[] {
  return [materialId, ...ids.filter((id) => id !== materialId)].slice(0, MAX_RECENT)
}

export function usePickedMaterials() {
  const [quantities, setQuantities] = useState(readQuantities)
  const [recentIds, setRecentIds] = useState(() => {
    const stored = readRecentIds()
    const fromQuantities = Object.keys(readQuantities()).filter(
      (id) => !stored.includes(id) && !isPinnedAccessory(id),
    )
    return [...stored, ...fromQuantities].slice(0, MAX_RECENT)
  })

  useEffect(() => {
    localStorage.setItem(QUANTITY_KEY, JSON.stringify(quantities))
  }, [quantities])

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds))
  }, [recentIds])

  const quantitiesRef = useRef(quantities)
  quantitiesRef.current = quantities

  const setQuantity = useCallback((materialId: string, quantity: number) => {
    const current = quantitiesRef.current
    const previous = current[materialId] ?? 0
    const delta = quantity - previous
    const next = { ...current }

    writeQuantity(next, materialId, quantity)

    if (countsAsSign(materialId) && delta !== 0) {
      for (const accessory of pinnedAccessories) {
        writeQuantity(next, accessory.id, (current[accessory.id] ?? 0) + delta)
      }
    }

    quantitiesRef.current = next
    setQuantities(next)

    if (!isPinnedAccessory(materialId) && quantity > previous) {
      setRecentIds((ids) => rememberId(ids, materialId))
    }
  }, [])

  const clearQuantities = useCallback(() => {
    setQuantities({})
  }, [])

  return { quantities, recentIds, setQuantity, clearQuantities }
}
