import { useMemo } from "react"
import { calculateNights } from "@/core/pms/format"
import { pmsActions, usePmsStore } from "@/core/pms/store"
import type {
  FolioCharge,
  Reservation,
  ReservationStatus,
} from "@/core/pms/types"

export interface ReservationWithFolio {
  reservation: Reservation
  nights: number
  roomTotal: number
  charges: FolioCharge[]
  servicesTotal: number
  grandTotal: number
  balanceDue: number
}

export function useReservations(
  statusFilter: ReservationStatus | "all",
  search: string
) {
  const db = usePmsStore()

  const summary = useMemo(() => {
    let confirmed = 0
    let checkedIn = 0
    let checkedOut = 0
    let totalDeposits = 0
    for (const res of db.reservations) {
      if (res.status === "confirmed") confirmed += 1
      if (res.status === "checked_in") checkedIn += 1
      if (res.status === "checked_out") checkedOut += 1
      if (res.status === "confirmed" || res.status === "checked_in") {
        totalDeposits += res.deposit
      }
    }
    return {
      total: db.reservations.length,
      confirmed,
      checkedIn,
      checkedOut,
      totalDeposits,
    }
  }, [db.reservations])

  const items = useMemo<ReservationWithFolio[]>(() => {
    const query = search.trim().toLocaleLowerCase("vi")
    return db.reservations
      .map((reservation) => {
        const nights = calculateNights(
          reservation.checkInDate,
          reservation.checkOutDate
        )
        const roomTotal = nights * reservation.nightlyRate
        const charges = db.folioCharges.filter(
          (c) => c.reservationId === reservation.id
        )
        const servicesTotal = charges.reduce((sum, c) => sum + c.totalAmount, 0)
        const grandTotal = roomTotal + servicesTotal
        const balanceDue = grandTotal - reservation.deposit
        return {
          reservation,
          nights,
          roomTotal,
          charges,
          servicesTotal,
          grandTotal,
          balanceDue,
        }
      })
      .filter(({ reservation }) => {
        if (statusFilter !== "all" && reservation.status !== statusFilter) {
          return false
        }
        if (query) {
          const hay = `${reservation.code} ${reservation.guestName} ${reservation.guestPhone} ${reservation.guestIdNumber} ${reservation.roomNumber}`.toLocaleLowerCase("vi")
          if (!hay.includes(query)) return false
        }
        return true
      })
  }, [db.reservations, db.folioCharges, statusFilter, search])

  return {
    summary,
    items,
    rooms: db.rooms,
    actions: pmsActions,
  }
}
