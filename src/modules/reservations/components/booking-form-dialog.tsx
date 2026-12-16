import { useState, type FormEvent } from "react"
import { CalendarPlus } from "lucide-react"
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
import {
  BOOKING_SOURCE_LABELS,
  ROOM_STATUS_META,
  ROOM_TYPE_LABELS,
  addDaysInputDate,
  calculateNights,
  formatCurrency,
  todayInputDate,
} from "@/core/pms/format"
import type {
  BookingSource,
  ReservationCreateInput,
  Room,
} from "@/core/pms/types"

interface BookingFormDialogProps {
  open: boolean
  rooms: Room[]
  onClose: () => void
  onSubmit: (input: ReservationCreateInput) => Promise<void>
}

export function BookingFormDialog({
  open,
  rooms,
  onClose,
  onSubmit,
}: BookingFormDialogProps) {
  const today = todayInputDate()
  const bookableRooms = rooms.filter((r) => r.status !== "out_of_order")
  const firstAvailable =
    bookableRooms.find((r) => r.status === "available") ?? bookableRooms[0]

  const [roomId, setRoomId] = useState(firstAvailable?.id ?? "")
  const [guestName, setGuestName] = useState("")
  const [guestPhone, setGuestPhone] = useState("")
  const [guestIdNumber, setGuestIdNumber] = useState("")
  const [nationality, setNationality] = useState("Việt Nam")
  const [guestsCount, setGuestsCount] = useState(2)
  const [checkInDate, setCheckInDate] = useState(today)
  const [checkOutDate, setCheckOutDate] = useState(addDaysInputDate(today, 2))
  const [deposit, setDeposit] = useState("1000000")
  const [source, setSource] = useState<BookingSource>("direct")
  const [immediateCheckIn, setImmediateCheckIn] = useState(false)
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)

  const selectedRoom = rooms.find((r) => r.id === roomId) ?? firstAvailable
  const nights = calculateNights(checkInDate, checkOutDate)
  const estimatedTotal = selectedRoom ? nights * selectedRoom.baseRate : 0

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!selectedRoom) {
      setError("Không có phòng khả dụng.")
      return
    }
    if (!guestName.trim() || !guestPhone.trim() || !guestIdNumber.trim()) {
      setError("Vui lòng nhập đầy đủ Tên khách, SĐT và Số CCCD/Hộ chiếu.")
      return
    }
    try {
      await onSubmit({
        roomId: selectedRoom.id,
        guestName,
        guestPhone,
        guestIdNumber,
        nationality,
        guestsCount,
        checkInDate,
        checkOutDate,
        deposit: Math.max(0, Number(deposit) || 0),
        source,
        notes,
        immediateCheckIn,
      })
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không thể tạo đặt phòng."
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="size-4 text-primary" />
            Tạo đặt phòng mới
          </DialogTitle>
          <DialogDescription>
            Hệ thống tự động kiểm tra trùng lịch phòng và tính tiền lưu trú dự
            kiến.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium sm:col-span-2">
              Chọn phòng *
              <Select
                value={selectedRoom?.id ?? ""}
                onChange={(e) => setRoomId(e.target.value)}
              >
                {bookableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    P.{r.number} · {ROOM_TYPE_LABELS[r.type]} ·{" "}
                    {formatCurrency(r.baseRate)}/đêm (
                    {ROOM_STATUS_META[r.status].label})
                  </option>
                ))}
              </Select>
            </label>

            <label className="grid gap-1 text-xs font-medium">
              Họ và tên khách *
              <Input
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Nguyễn Minh Tuấn"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Số điện thoại *
              <Input
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="0909 123 456"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              CCCD / Hộ chiếu *
              <Input
                required
                value={guestIdNumber}
                onChange={(e) => setGuestIdNumber(e.target.value)}
                placeholder="079094001122"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Quốc tịch
              <Input
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Ngày nhận phòng *
              <Input
                type="date"
                required
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Ngày trả phòng *
              <Input
                type="date"
                required
                min={addDaysInputDate(checkInDate, 1)}
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Số khách
              <Input
                type="number"
                min={1}
                max={selectedRoom?.capacity ?? 6}
                value={guestsCount}
                onChange={(e) =>
                  setGuestsCount(Math.max(1, Number(e.target.value) || 1))
                }
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Nguồn đặt phòng
              <Select
                value={source}
                onChange={(e) => setSource(e.target.value as BookingSource)}
              >
                {(Object.keys(BOOKING_SOURCE_LABELS) as BookingSource[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {BOOKING_SOURCE_LABELS[key]}
                    </option>
                  )
                )}
              </Select>
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Tiền đặt cọc (VNĐ)
              <Input
                type="number"
                min={0}
                step={50000}
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
              />
            </label>
            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={immediateCheckIn}
                  onChange={(e) => setImmediateCheckIn(e.target.checked)}
                />
                Nhận phòng ngay (Check-in luôn)
              </label>
            </div>
          </div>

          <label className="grid gap-1 text-xs font-medium">
            Ghi chú lễ tân
            <Textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Yêu cầu đón sân bay, tầng yên tĩnh, xuất VAT…"
            />
          </label>

          <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3.5 py-2.5 text-sm">
            <span className="text-muted-foreground">
              Tạm tính tiền phòng ({nights} đêm):
            </span>
            <strong className="text-base text-primary">
              {formatCurrency(estimatedTotal)}
            </strong>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit">Xác nhận đặt phòng</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
