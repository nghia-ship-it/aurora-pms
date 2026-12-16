import { useEffect, useSyncExternalStore } from "react"
import { request } from "@/core/api/client"
import {
  pmsDatabaseSchema,
  type AmenityCreateInput,
  type FolioChargeInput,
  type HousekeepingTaskInput,
  type HousekeepingTaskStatus,
  type LostAndFoundInput,
  type LostAndFoundStatus,
  type PmsDatabase,
  type ReservationCreateInput,
  type RoomStatus,
} from "./types"

const EMPTY_DB: PmsDatabase = {
  version: 1,
  rooms: [],
  reservations: [],
  serviceCatalog: [],
  folioCharges: [],
  housekeepingTasks: [],
  lostAndFound: [],
  amenities: [],
  amenityMovements: [],
}

interface PmsStoreState {
  data: PmsDatabase
  loading: boolean
  saving: boolean
  initialized: boolean
  error: string | null
}

let state: PmsStoreState = {
  data: EMPTY_DB,
  loading: false,
  saving: false,
  initialized: false,
  error: null,
}

let inflightLoad: Promise<void> | null = null
const listeners = new Set<() => void>()

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

function setState(partial: Partial<PmsStoreState>): void {
  state = { ...state, ...partial }
  emitChange()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getStateSnapshot(): PmsStoreState {
  return state
}

function getDataSnapshot(): PmsDatabase {
  return state.data
}

async function fetchBootstrap(force = false): Promise<void> {
  if (inflightLoad && !force) return inflightLoad
  setState({ loading: true, error: null })
  const promise = request("/pms/bootstrap")
    .then((raw) => {
      const parsed = pmsDatabaseSchema.parse(raw)
      setState({
        data: parsed,
        loading: false,
        initialized: true,
        error: null,
      })
    })
    .catch((cause: unknown) => {
      setState({
        loading: false,
        error:
          cause instanceof Error
            ? cause.message
            : "Không kết nối được tới máy chủ MongoDB PMS.",
      })
    })
    .finally(() => {
      inflightLoad = null
    })
  inflightLoad = promise
  return promise
}

async function mutateApi(
  path: string,
  options: RequestInit
): Promise<PmsDatabase> {
  setState({ saving: true })
  try {
    const raw = await request(path, options)
    const parsed = pmsDatabaseSchema.parse(raw)
    setState({
      data: parsed,
      saving: false,
      initialized: true,
      error: null,
    })
    return parsed
  } catch (cause) {
    setState({ saving: false })
    throw cause
  }
}

export function usePmsStatus() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getStateSnapshot,
    getStateSnapshot
  )

  useEffect(() => {
    if (!snapshot.initialized && !snapshot.loading && !snapshot.error) {
      void fetchBootstrap()
    }
  }, [snapshot.initialized, snapshot.loading, snapshot.error])

  return {
    loading: snapshot.loading,
    saving: snapshot.saving,
    initialized: snapshot.initialized,
    error: snapshot.error,
    reload: () => fetchBootstrap(true),
  }
}

export function usePmsStore(): PmsDatabase {
  const data = useSyncExternalStore(
    subscribe,
    getDataSnapshot,
    getDataSnapshot
  )

  useEffect(() => {
    if (!state.initialized && !state.loading && !state.error) {
      void fetchBootstrap()
    }
  }, [])

  return data
}

export const pmsActions = {
  reload(): Promise<void> {
    return fetchBootstrap(true)
  },

  async resetDemoData(): Promise<void> {
    await mutateApi("/pms/reset", { method: "POST" })
  },

  async updateRoomStatus(
    roomId: string,
    status: RoomStatus,
    note?: string
  ): Promise<void> {
    await mutateApi(`/rooms/${encodeURIComponent(roomId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, note }),
    })
  },

  async createReservation(input: ReservationCreateInput): Promise<void> {
    await mutateApi("/reservations", {
      method: "POST",
      body: JSON.stringify(input),
    })
  },

  async checkInReservation(
    reservationId: string,
    updates?: { guestIdNumber?: string; deposit?: number }
  ): Promise<void> {
    await mutateApi(
      `/reservations/${encodeURIComponent(reservationId)}/check-in`,
      {
        method: "POST",
        body: JSON.stringify(updates ?? {}),
      }
    )
  },

  async checkOutReservation(reservationId: string): Promise<void> {
    await mutateApi(
      `/reservations/${encodeURIComponent(reservationId)}/check-out`,
      {
        method: "POST",
      }
    )
  },

  async cancelReservation(reservationId: string): Promise<void> {
    await mutateApi(
      `/reservations/${encodeURIComponent(reservationId)}/cancel`,
      {
        method: "POST",
      }
    )
  },

  async moveRoom(reservationId: string, targetRoomId: string): Promise<void> {
    await mutateApi(
      `/reservations/${encodeURIComponent(reservationId)}/move-room`,
      {
        method: "POST",
        body: JSON.stringify({ targetRoomId }),
      }
    )
  },

  async addFolioCharge(input: FolioChargeInput): Promise<void> {
    await mutateApi("/folio-charges", {
      method: "POST",
      body: JSON.stringify(input),
    })
  },

  async removeFolioCharge(chargeId: string): Promise<void> {
    await mutateApi(`/folio-charges/${encodeURIComponent(chargeId)}`, {
      method: "DELETE",
    })
  },

  async createHousekeepingTask(input: HousekeepingTaskInput): Promise<void> {
    await mutateApi("/housekeeping-tasks", {
      method: "POST",
      body: JSON.stringify(input),
    })
  },

  async advanceHousekeepingTask(
    taskId: string,
    status: HousekeepingTaskStatus,
    assignedTo?: string,
    consumeAmenities = true
  ): Promise<void> {
    await mutateApi(`/housekeeping-tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status, assignedTo, consumeAmenities }),
    })
  },

  async createLostFoundItem(input: LostAndFoundInput): Promise<void> {
    await mutateApi("/lost-found", {
      method: "POST",
      body: JSON.stringify(input),
    })
  },

  async updateLostFoundStatus(
    id: string,
    status: LostAndFoundStatus,
    claimedBy?: string
  ): Promise<void> {
    await mutateApi(`/lost-found/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status, claimedBy }),
    })
  },

  async restockAmenity(
    amenityId: string,
    quantity: number,
    note?: string
  ): Promise<void> {
    await mutateApi(`/amenities/${encodeURIComponent(amenityId)}/restock`, {
      method: "POST",
      body: JSON.stringify({ quantity, note }),
    })
  },

  async issueAmenity(
    amenityId: string,
    quantity: number,
    roomNumber?: string,
    note?: string
  ): Promise<void> {
    await mutateApi(`/amenities/${encodeURIComponent(amenityId)}/issue`, {
      method: "POST",
      body: JSON.stringify({ quantity, roomNumber, note }),
    })
  },

  async createAmenityItem(input: AmenityCreateInput): Promise<void> {
    await mutateApi("/amenities", {
      method: "POST",
      body: JSON.stringify(input),
    })
  },
}
