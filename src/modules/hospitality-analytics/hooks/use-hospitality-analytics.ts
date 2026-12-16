import { useMemo } from "react"
import {
  BOOKING_SOURCE_LABELS,
  ROOM_TYPE_LABELS,
  SERVICE_CATEGORY_LABELS,
  calculateNights,
} from "@/core/pms/format"
import { usePmsStore } from "@/core/pms/store"
import type {
  BookingSource,
  RoomType,
  ServiceCategory,
} from "@/core/pms/types"

export function useHospitalityAnalytics() {
  const db = usePmsStore()

  return useMemo(() => {
    const totalRooms = db.rooms.length
    const outOfOrderRooms = db.rooms.filter(
      (r) => r.status === "out_of_order"
    ).length
    const sellableRooms = Math.max(1, totalRooms - outOfOrderRooms)
    const occupiedRoomsList = db.rooms.filter((r) => r.status === "occupied")
    const occupiedCount = occupiedRoomsList.length

    const occupancyRate = (occupiedCount / sellableRooms) * 100
    const dailyRoomRevenue = occupiedRoomsList.reduce(
      (sum, r) => sum + r.baseRate,
      0
    )
    const adr = occupiedCount > 0 ? dailyRoomRevenue / occupiedCount : 0
    const revPar = dailyRoomRevenue / sellableRooms

    const validReservations = db.reservations.filter(
      (r) => r.status === "checked_in" || r.status === "checked_out"
    )
    const cumulativeRoomRevenue = validReservations.reduce(
      (sum, r) =>
        sum + calculateNights(r.checkInDate, r.checkOutDate) * r.nightlyRate,
      0
    )
    const cumulativeServiceRevenue = db.folioCharges.reduce(
      (sum, c) => sum + c.totalAmount,
      0
    )
    const totalRevenue = cumulativeRoomRevenue + cumulativeServiceRevenue

    const serviceByCategory = (
      Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]
    ).map((cat) => {
      const amount = db.folioCharges
        .filter((c) => c.category === cat)
        .reduce((sum, c) => sum + c.totalAmount, 0)
      return {
        key: cat,
        label: SERVICE_CATEGORY_LABELS[cat],
        amount,
        percent:
          cumulativeServiceRevenue > 0
            ? (amount / cumulativeServiceRevenue) * 100
            : 0,
      }
    })

    const occupancyByType = (
      Object.keys(ROOM_TYPE_LABELS) as RoomType[]
    ).map((type) => {
      const ofType = db.rooms.filter((r) => r.type === type)
      const occupied = ofType.filter((r) => r.status === "occupied").length
      return {
        key: type,
        label: ROOM_TYPE_LABELS[type],
        total: ofType.length,
        occupied,
        rate: ofType.length > 0 ? (occupied / ofType.length) * 100 : 0,
      }
    })

    const sourceBreakdown = (
      Object.keys(BOOKING_SOURCE_LABELS) as BookingSource[]
    ).map((source) => {
      const count = db.reservations.filter(
        (r) => r.source === source && r.status !== "cancelled"
      ).length
      return {
        key: source,
        label: BOOKING_SOURCE_LABELS[source],
        count,
      }
    })

    const topRooms = [...db.rooms]
      .map((room) => {
        const roomRev = db.reservations
          .filter(
            (res) =>
              res.roomId === room.id &&
              (res.status === "checked_in" || res.status === "checked_out")
          )
          .reduce(
            (sum, res) =>
              sum +
              calculateNights(res.checkInDate, res.checkOutDate) *
                res.nightlyRate,
            0
          )
        const serviceRev = db.folioCharges
          .filter((chg) => chg.roomId === room.id)
          .reduce((sum, chg) => sum + chg.totalAmount, 0)
        return {
          roomNumber: room.number,
          typeLabel: ROOM_TYPE_LABELS[room.type],
          roomRev,
          serviceRev,
          total: roomRev + serviceRev,
        }
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)

    return {
      totalRooms,
      sellableRooms,
      occupiedCount,
      outOfOrderRooms,
      occupancyRate,
      adr,
      revPar,
      dailyRoomRevenue,
      cumulativeRoomRevenue,
      cumulativeServiceRevenue,
      totalRevenue,
      serviceByCategory,
      occupancyByType,
      sourceBreakdown,
      topRooms,
    }
  }, [db])
}
