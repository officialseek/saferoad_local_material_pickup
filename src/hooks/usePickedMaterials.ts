import { useCallback, useEffect, useRef, useState } from 'react'
import { catalogAccessories, isPinnedAccessory, pinnedAccessories } from '../data/accessories'
import { countsAsSign, materials } from '../data/materials'
import { getPackageContents } from '../data/packages'

const RECENT_KEY = 'seeklabs.recentMaterialIds'
const QUANTITY_KEY = 'seeklabs.pickedQuantities'
const MAX_RECENT = 16

const knownIds = new Set([
  ...materials.map((material) => material.id),
  ...catalogAccessories.map((material) => material.id),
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
  if (ids.includes(materialId)) return ids
  return [materialId, ...ids].slice(0, MAX_RECENT)
}

function rememberSelection(ids: string[], materialId: string): string[] {
  let next = rememberId(ids, materialId)
  const packageContents = getPackageContents(materialId)
  if (!packageContents) return next

  for (const accessoryId of Object.keys(packageContents)) {
    if (!isPinnedAccessory(accessoryId)) {
      next = rememberId(next, accessoryId)
    }
  }
  return next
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

    if (delta !== 0) {
      const packageContents = getPackageContents(materialId)
      if (packageContents) {
        for (const [accessoryId, amount] of Object.entries(packageContents)) {
          writeQuantity(next, accessoryId, (current[accessoryId] ?? 0) + delta * amount)
        }
      } else if (countsAsSign(materialId)) {
        for (const accessory of pinnedAccessories) {
          writeQuantity(next, accessory.id, (current[accessory.id] ?? 0) + delta)
        }
      }
    }

    quantitiesRef.current = next
    setQuantities(next)

    if (!isPinnedAccessory(materialId) && quantity > previous) {
      setRecentIds((ids) => rememberSelection(ids, materialId))
    }
  }, [])

  const clearQuantities = useCallback(() => {
    setQuantities({})
  }, [])

  return { quantities, recentIds, setQuantity, clearQuantities }
}
