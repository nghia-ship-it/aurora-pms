import { useState, type FormEvent } from "react"
import { Button } from "@/core/components/ui/button"
import { Textarea } from "@/core/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog"
import { Select } from "@/core/components/pms-ui"
import {
  HOUSEKEEPING_PRIORITY_META,
  HOUSEKEEPING_TYPE_LABELS,
  ROOM_STATUS_META,
} from "@/core/pms/format"
import type {
  HousekeepingPriority,
  HousekeepingTaskInput,
  HousekeepingTaskType,
  Room,
} from "@/core/pms/types"
import { HOUSEKEEPING_STAFF } from "../hooks/use-housekeeping"

interface TaskFormDialogProps {
  open: boolean
  rooms: Room[]
  onClose: () => void
  onSubmit: (input: HousekeepingTaskInput) => Promise<void>
}

export function TaskFormDialog({
  open,
  rooms,
  onClose,
  onSubmit,
}: TaskFormDialogProps) {
  const defaultRoom =
    rooms.find((r) => r.status === "dirty") ?? rooms[0]

  const [roomId, setRoomId] = useState(defaultRoom?.id ?? "")
  const [type, setType] = useState<HousekeepingTaskType>("checkout_clean")
  const [priority, setPriority] = useState<HousekeepingPriority>("high")
  const [assignedTo, setAssignedTo] = useState(HOUSEKEEPING_STAFF[0])
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!roomId) {
      setError("Vui lòng chọn phòng.")
      return
    }
    try {
      await onSubmit({ roomId, type, priority, assignedTo, notes })
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không thể tạo nhiệm vụ."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Phân công dọn phòng mới</DialogTitle>
          <DialogDescription>
            Tạo phiếu công việc cho bộ phận Buồng phòng theo từng phòng và mức
            độ ưu tiên.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-3.5">
          <label className="grid gap-1 text-xs font-medium">
            Phòng *
            <Select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  P.{r.number} (Tầng {r.floor}) · {ROOM_STATUS_META[r.status].label}
                </option>
              ))}
            </Select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">
              Loại công việc
              <Select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as HousekeepingTaskType)
                }
              >
                {(
                  Object.keys(
                    HOUSEKEEPING_TYPE_LABELS
                  ) as HousekeepingTaskType[]
                ).map((key) => (
                  <option key={key} value={key}>
                    {HOUSEKEEPING_TYPE_LABELS[key]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Mức ưu tiên
              <Select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as HousekeepingPriority)
                }
              >
                {(
                  Object.keys(
                    HOUSEKEEPING_PRIORITY_META
                  ) as HousekeepingPriority[]
                ).map((key) => (
                  <option key={key} value={key}>
                    {HOUSEKEEPING_PRIORITY_META[key].label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <label className="grid gap-1 text-xs font-medium">
            Nhân viên phụ trách
            <Select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
            >
              {HOUSEKEEPING_STAFF.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
              <option value="Chưa phân công">Chưa phân công</option>
            </Select>
          </label>
          <label className="grid gap-1 text-xs font-medium">
            Ghi chú công việc
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Bổ sung thêm gối phụ, thay bộ khăn tắm…"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">Giao việc</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
