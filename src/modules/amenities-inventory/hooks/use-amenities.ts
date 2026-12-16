import { useMemo } from "react"
import { pmsActions, usePmsStore } from "@/core/pms/store"
import type { AmenityCategory } from "@/core/pms/types"

export function useAmenities(filters: {
  category: AmenityCategory | "all"
  lowStockOnly: boolean
  search: string
}) {
  const db = usePmsStore()

  const summary = useMemo(() => {
    let lowStockCount = 0
    let totalInventoryValue = 0
    for (const item of db.amenities) {
      if (item.stock <= item.minStock) lowStockCount += 1
      totalInventoryValue += item.stock * item.unitCost
    }
    return {
      totalSkus: db.amenities.length,
      lowStockCount,
      totalInventoryValue,
      movementsCount: db.amenityMovements.length,
    }
  }, [db.amenities, db.amenityMovements.length])

  const amenities = useMemo(() => {
    const query = filters.search.trim().toLocaleLowerCase("vi")
    return db.amenities.filter((item) => {
      if (filters.category !== "all" && item.category !== filters.category) {
        return false
      }
      if (filters.lowStockOnly && item.stock > item.minStock) return false
      if (query) {
        const hay = `${item.sku} ${item.name}`.toLocaleLowerCase("vi")
        if (!hay.includes(query)) return false
      }
      return true
    })
  }, [db.amenities, filters])

  return {
    summary,
    amenities,
    movements: db.amenityMovements,
    rooms: db.rooms,
    actions: pmsActions,
  }
}
