import { useMemo } from "react"
import { pmsActions, usePmsStore } from "@/core/pms/store"
import type { ServiceCategory } from "@/core/pms/types"

export function useFolioServices(filters: {
  category: ServiceCategory | "all"
  settled: "all" | "unsettled" | "settled"
  search: string
}) {
  const db = usePmsStore()

  const activeReservations = useMemo(
    () => db.reservations.filter((r) => r.status === "checked_in"),
    [db.reservations]
  )

  const summary = useMemo(() => {
    let unsettledAmount = 0
    let settledAmount = 0
    for (const charge of db.folioCharges) {
      if (charge.settled) settledAmount += charge.totalAmount
      else unsettledAmount += charge.totalAmount
    }
    return {
      totalCharges: db.folioCharges.length,
      unsettledAmount,
      settledAmount,
      activeRoomsCount: activeReservations.length,
    }
  }, [db.folioCharges, activeReservations.length])

  const charges = useMemo(() => {
    const query = filters.search.trim().toLocaleLowerCase("vi")
    return db.folioCharges.filter((item) => {
      if (filters.category !== "all" && item.category !== filters.category) {
        return false
      }
      if (filters.settled === "unsettled" && item.settled) return false
      if (filters.settled === "settled" && !item.settled) return false
      if (query) {
        const hay = `${item.roomNumber} ${item.serviceName} ${item.note}`.toLocaleLowerCase("vi")
        if (!hay.includes(query)) return false
      }
      return true
    })
  }, [db.folioCharges, filters])

  return {
    summary,
    charges,
    activeReservations,
    serviceCatalog: db.serviceCatalog,
    actions: pmsActions,
  }
}
