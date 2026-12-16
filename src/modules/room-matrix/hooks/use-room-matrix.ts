import { useMemo } from "react"
import { pmsActions, usePmsStore } from "@/core/pms/store"
import type {
  FolioCharge,
  Reservation,
  Room,
  RoomStatus,
  RoomType,
} from "@/core/pms/types"

export interface RoomWithContext {
  room: Room
  reservation: Reservation | null
  unsettledCharges: FolioCharge[]
  unsettledTotal: number
}

export function useRoomMatrix(filters: {
  search: string
  floor: string
  type: RoomType | "all"
  status: RoomStatus | "all"
}) {
  const db = usePmsStore()

  const summary = useMemo(() => {
    const counts: Record<RoomStatus, number> = {
      available: 0,
      occupied: 0,
      dirty: 0,
      cleaning: 0,
      out_of_order: 0,
    }
    for (const room of db.rooms) {
      counts[room.status] += 1
    }
    return {
      total: db.rooms.length,
      ...counts,
    }
  }, [db.rooms])

  const floors = useMemo(() => {
    const set = new Set<number>(db.rooms.map((r) => r.floor))
    return Array.from(set).sort((a, b) => a - b)
  }, [db.rooms])

  const roomsWithContext = useMemo<RoomWithContext[]>(() => {
    const query = filters.search.trim().toLocaleLowerCase("vi")
    return db.rooms
      .map((room) => {
        const reservation = room.currentReservationId
          ? db.reservations.find((r) => r.id === room.currentReservationId) ??
            null
          : null
        const unsettledCharges = reservation
          ? db.folioCharges.filter(
              (c) => c.reservationId === reservation.id && !c.settled
            )
          : []
        const unsettledTotal = unsettledCharges.reduce(
          (sum, item) => sum + item.totalAmount,
          0
        )
        return { room, reservation, unsettledCharges, unsettledTotal }
      })
      .filter(({ room, reservation }) => {
        if (filters.floor !== "all" && String(room.floor) !== filters.floor) {
          return false
        }
        if (filters.type !== "all" && room.type !== filters.type) {
          return false
        }
        if (filters.status !== "all" && room.status !== filters.status) {
          return false
        }
        if (query) {
          const hay = `${room.number} ${room.note} ${reservation?.guestName ?? ""} ${reservation?.code ?? ""}`.toLocaleLowerCase("vi")
          if (!hay.includes(query)) return false
        }
        return true
      })
  }, [db.rooms, db.reservations, db.folioCharges, filters])

  const groupedByFloor = useMemo(() => {
    const map = new Map<number, RoomWithContext[]>()
    for (const entry of roomsWithContext) {
      const list = map.get(entry.room.floor) ?? []
      list.push(entry)
      map.set(entry.room.floor, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [roomsWithContext])

  const availableTargetRooms = useMemo(
    () => db.rooms.filter((r) => r.status === "available"),
    [db.rooms]
  )

  return {
    summary,
    floors,
    groupedByFloor,
    availableTargetRooms,
    serviceCatalog: db.serviceCatalog,
    allRooms: db.rooms,
    allReservations: db.reservations,
    allCharges: db.folioCharges,
    actions: pmsActions,
  }
}
