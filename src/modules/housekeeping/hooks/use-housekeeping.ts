import { useMemo } from "react"
import { pmsActions, usePmsStore } from "@/core/pms/store"
import type { HousekeepingTaskStatus, LostAndFoundStatus } from "@/core/pms/types"

export const HOUSEKEEPING_STAFF = [
  "Nguyễn Thị Lan",
  "Trần Văn Minh",
  "Lê Thu Hà",
  "Phạm Hồng Nhung",
]

export function useHousekeeping(
  statusFilter: HousekeepingTaskStatus | "all",
  floorFilter: string
) {
  const db = usePmsStore()

  const summary = useMemo(() => {
    let pending = 0
    let inProgress = 0
    let completed = 0
    let urgent = 0
    for (const task of db.housekeepingTasks) {
      if (task.status === "pending") pending += 1
      if (task.status === "in_progress") inProgress += 1
      if (task.status === "completed" || task.status === "inspected") {
        completed += 1
      }
      if (
        task.priority === "urgent" &&
        (task.status === "pending" || task.status === "in_progress")
      ) {
        urgent += 1
      }
    }
    return {
      total: db.housekeepingTasks.length,
      pending,
      inProgress,
      completed,
      urgent,
    }
  }, [db.housekeepingTasks])

  const tasks = useMemo(() => {
    return db.housekeepingTasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false
      if (floorFilter !== "all" && String(task.floor) !== floorFilter) {
        return false
      }
      return true
    })
  }, [db.housekeepingTasks, statusFilter, floorFilter])

  const floors = useMemo(() => {
    return Array.from(new Set(db.rooms.map((r) => r.floor))).sort(
      (a, b) => a - b
    )
  }, [db.rooms])

  return {
    summary,
    tasks,
    floors,
    rooms: db.rooms,
    actions: pmsActions,
  }
}

export function useLostAndFound(
  statusFilter: LostAndFoundStatus | "all",
  search: string
) {
  const db = usePmsStore()

  const items = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("vi")
    return db.lostAndFound.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (query) {
        const hay = `${item.itemName} ${item.description} ${item.foundLocation} ${item.roomNumber} ${item.claimedBy}`.toLocaleLowerCase("vi")
        if (!hay.includes(query)) return false
      }
      return true
    })
  }, [db.lostAndFound, statusFilter, search])

  return {
    items,
    rooms: db.rooms,
    totalCount: db.lostAndFound.length,
    storedCount: db.lostAndFound.filter((i) => i.status === "stored").length,
    returnedCount: db.lostAndFound.filter((i) => i.status === "returned").length,
    actions: pmsActions,
  }
}
