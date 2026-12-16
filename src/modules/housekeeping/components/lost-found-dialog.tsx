import { useState, type FormEvent } from "react"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Textarea } from "@/core/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog"
import { Select } from "@/core/components/pms-ui"
import type { LostAndFoundInput, Room } from "@/core/pms/types"
import { HOUSEKEEPING_STAFF } from "../hooks/use-housekeeping"

interface LostFoundDialogProps {
  open: boolean
  rooms: Room[]
  onClose: () => void
  onSubmit: (input: LostAndFoundInput) => Promise<void>
}

export function LostFoundDialog({
  open,
  rooms,
  onClose,
  onSubmit,
}: LostFoundDialogProps) {
  const [itemName, setItemName] = useState("")
  const [description, setDescription] = useState("")
  const [roomNumber, setRoomNumber] = useState(rooms[0]?.number ?? "101")
  const [foundLocation, setFoundLocation] = useState("")
  const [foundBy, setFoundBy] = useState(HOUSEKEEPING_STAFF[0])
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!itemName.trim() || !description.trim()) {
      setError("Vui lòng nhập tên vật phẩm và mô tả chi tiết.")
      return
    }
    try {
      await onSubmit({
        itemName,
        description,
        foundLocation: foundLocation.trim() || `Phòng ${roomNumber}`,
        roomNumber,
        foundBy,
        notes,
      })
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không lưu được hồ sơ."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ghi nhận đồ thất lạc mới</DialogTitle>
          <DialogDescription>
            Lưu vết tài sản khách để quên để đối chiếu và bàn giao khi khách liên
            hệ.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3.5">
          <label className="grid gap-1 text-xs font-medium">
            Tên tài sản / Đồ vật *
            <Input
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Ví dụ: Tai nghe AirPods Pro 2"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">
              Phòng liên quan
              <Select
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.number}>
                    Phòng {r.number}
                  </option>
                ))}
                <option value="Khu vực chung">Khu vực chung</option>
              </Select>
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Nhân viên nhặt được
              <Select
                value={foundBy}
                onChange={(e) => setFoundBy(e.target.value)}
              >
                {HOUSEKEEPING_STAFF.map((staff) => (
                  <option key={staff} value={staff}>
                    {staff}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <label className="grid gap-1 text-xs font-medium">
            Vị trí tìm thấy cụ thể
            <Input
              value={foundLocation}
              onChange={(e) => setFoundLocation(e.target.value)}
              placeholder="Ví dụ: Ngăn kéo bàn trang điểm / Dưới gối"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium">
            Mô tả đặc điểm nhận dạng *
            <Textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Màu sắc, tình trạng, vỏ ốp đi kèm…"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium">
            Ghi chú xử lý
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Đã báo lễ tân gọi khách…"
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
            <Button type="submit">Lưu hồ sơ</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
