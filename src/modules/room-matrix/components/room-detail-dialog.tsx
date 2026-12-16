import { useState, type FormEvent } from "react"
import { ArrowRightLeft, CheckCircle2, LogIn, LogOut, Plus, Wrench } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog"
import { Select, StatusBadge } from "@/core/components/pms-ui"
import {
  ROOM_STATUS_META,
  ROOM_TYPE_LABELS,
  addDaysInputDate,
  calculateNights,
  formatCurrency,
  formatDate,
  todayInputDate,
} from "@/core/pms/format"
import type { Room, RoomStatus, ServiceCatalogItem } from "@/core/pms/types"
import type { RoomWithContext } from "../hooks/use-room-matrix"

interface RoomDetailDialogProps {
  context: RoomWithContext | null
  availableRooms: Room[]
  serviceCatalog: ServiceCatalogItem[]
  onClose: () => void
  onWalkInCheckIn: (input: {
    roomId: string
    guestName: string
    guestPhone: string
    guestIdNumber: string
    nationality: string
    guestsCount: number
    checkInDate: string
    checkOutDate: string
    deposit: number
    notes: string
  }) => Promise<void>
  onCheckOut: (reservationId: string) => Promise<void>
  onMoveRoom: (reservationId: string, targetRoomId: string) => Promise<void>
  onAddCharge: (input: {
    reservationId: string
    serviceId: string
    quantity: number
    note?: string
  }) => Promise<void>
  onChangeStatus: (
    roomId: string,
    status: RoomStatus,
    note?: string
  ) => Promise<void>
}

export function RoomDetailDialog({
  context,
  availableRooms,
  serviceCatalog,
  onClose,
  onWalkInCheckIn,
  onCheckOut,
  onMoveRoom,
  onAddCharge,
  onChangeStatus,
}: RoomDetailDialogProps) {
  const today = todayInputDate()
  const [guestName, setGuestName] = useState("")
  const [guestPhone, setGuestPhone] = useState("")
  const [guestIdNumber, setGuestIdNumber] = useState("")
  const [checkOutDate, setCheckOutDate] = useState(addDaysInputDate(today, 1))
  const [guestsCount, setGuestsCount] = useState(1)
  const [deposit, setDeposit] = useState("500000")
  const [notes, setNotes] = useState("")
  const [walkInOpen, setWalkInOpen] = useState(false)

  const [selectedServiceId, setSelectedServiceId] = useState(
    serviceCatalog[0]?.id ?? ""
  )
  const [chargeQty, setChargeQty] = useState(1)
  const [chargeNote, setChargeNote] = useState("")
  const [targetRoomId, setTargetRoomId] = useState("")
  const [statusNote, setStatusNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  if (!context) return null
  const { room, reservation, unsettledCharges, unsettledTotal } = context
  const meta = ROOM_STATUS_META[room.status]

  const nights = reservation
    ? calculateNights(reservation.checkInDate, reservation.checkOutDate)
    : 1
  const roomSubtotal = reservation ? nights * reservation.nightlyRate : 0
  const grandTotal = roomSubtotal + unsettledTotal
  const balanceDue = reservation ? grandTotal - reservation.deposit : 0

  async function handleWalkInSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!guestName.trim() || !guestPhone.trim() || !guestIdNumber.trim()) {
      setError("Vui lòng nhập đầy đủ Họ tên, SĐT và Số CCCD/Hộ chiếu.")
      return
    }
    try {
      await onWalkInCheckIn({
        roomId: room.id,
        guestName,
        guestPhone,
        guestIdNumber,
        nationality: "Việt Nam",
        guestsCount,
        checkInDate: today,
        checkOutDate,
        deposit: Math.max(0, Number(deposit) || 0),
        notes,
      })
      toast.success(`Đã nhận phòng P.${room.number} cho khách ${guestName}.`)
      onClose()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể check-in.")
    }
  }

  async function handleQuickCharge(event: FormEvent) {
    event.preventDefault()
    if (!reservation) return
    setError(null)
    try {
      await onAddCharge({
        reservationId: reservation.id,
        serviceId: selectedServiceId,
        quantity: chargeQty,
        note: chargeNote,
      })
      setChargeQty(1)
      setChargeNote("")
      toast.success(`Đã ghi nợ dịch vụ vào phòng ${room.number}.`)
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không thể ghi nợ dịch vụ."
      )
    }
  }

  async function handleMoveRoom() {
    if (!reservation || !targetRoomId) return
    setError(null)
    try {
      await onMoveRoom(reservation.id, targetRoomId)
      toast.success(`Đã chuyển khách từ P.${room.number} sang phòng mới.`)
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không thể chuyển phòng."
      )
    }
  }

  async function handleCheckoutClick() {
    if (!reservation) return
    setError(null)
    try {
      await onCheckOut(reservation.id)
      toast.success(
        `Đã thanh toán & Check-out P.${room.number}. Phòng chuyển sang Chờ dọn.`
      )
      onClose()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể check-out.")
    }
  }

  async function handleStatusUpdate(nextStatus: RoomStatus) {
    setError(null)
    try {
      await onChangeStatus(
        room.id,
        nextStatus,
        statusNote.trim() ? statusNote.trim() : undefined
      )
      toast.success(
        `Phòng ${room.number} đã chuyển sang trạng thái "${ROOM_STATUS_META[nextStatus].label}".`
      )
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không cập nhật được trạng thái."
      )
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5 pr-6">
            <DialogTitle className="text-xl">
              Phòng {room.number} · Tầng {room.floor}
            </DialogTitle>
            <StatusBadge
              label={meta.label}
              className={meta.badgeClass}
              dotClassName={meta.dotClass}
            />
          </div>
          <DialogDescription>
            Hạng {ROOM_TYPE_LABELS[room.type]} · Giá niêm yết{" "}
            {formatCurrency(room.baseRate)}/đêm · Sức chứa tối đa {room.capacity}{" "}
            khách
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {room.amenities.map((item) => (
            <span
              key={item}
              className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
            >
              {item}
            </span>
          ))}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {room.status === "occupied" && reservation && (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/30 p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold">Thông tin khách đang lưu trú</h3>
                <span className="text-xs font-medium text-muted-foreground">
                  Mã: {reservation.code}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Khách hàng</dt>
                  <dd className="font-medium">{reservation.guestName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Số điện thoại</dt>
                  <dd>{reservation.guestPhone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">CCCD / Hộ chiếu</dt>
                  <dd>{reservation.guestIdNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Nhận phòng</dt>
                  <dd>{formatDate(reservation.checkInDate)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Trả phòng</dt>
                  <dd>{formatDate(reservation.checkOutDate)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Số đêm</dt>
                  <dd>{nights} đêm</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border p-4">
              <h3 className="mb-3 font-semibold">Tổng hợp hóa đơn (Folio)</h3>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Tiền phòng ({nights} đêm × {formatCurrency(reservation.nightlyRate)})
                  </span>
                  <span className="font-medium">{formatCurrency(roomSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Dịch vụ phát sinh ({unsettledCharges.length} mục)
                  </span>
                  <span className="font-medium">{formatCurrency(unsettledTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Đã đặt cọc</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    -{formatCurrency(reservation.deposit)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-semibold">
                  <span>Còn phải thanh toán</span>
                  <span className="text-primary">{formatCurrency(balanceDue)}</span>
                </div>
              </div>

              {unsettledCharges.length > 0 && (
                <ul className="mt-3 divide-y rounded-lg border bg-muted/20 px-3 text-xs">
                  {unsettledCharges.map((chg) => (
                    <li
                      key={chg.id}
                      className="flex items-center justify-between py-2"
                    >
                      <span>
                        {chg.serviceName} × {chg.quantity}
                      </span>
                      <span className="font-medium">
                        {formatCurrency(chg.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              onSubmit={handleQuickCharge}
              className="rounded-xl border bg-card p-3.5"
            >
              <h4 className="mb-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Ghi nợ dịch vụ nhanh vào phòng
              </h4>
              <div className="grid gap-2 sm:grid-cols-[1fr_72px_1fr_auto]">
                <Select
                  aria-label="Chọn dịch vụ"
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                >
                  {serviceCatalog.map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.name} ({formatCurrency(srv.unitPrice)})
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  aria-label="Số lượng"
                  value={chargeQty}
                  onChange={(e) =>
                    setChargeQty(Math.max(1, Number(e.target.value) || 1))
                  }
                />
                <Input
                  placeholder="Ghi chú (tùy chọn)"
                  value={chargeNote}
                  onChange={(e) => setChargeNote(e.target.value)}
                />
                <Button type="submit" variant="secondary">
                  <Plus />
                  Ghi nợ
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Chọn phòng chuyển đến"
                  className="w-44"
                  value={targetRoomId}
                  onChange={(e) => setTargetRoomId(e.target.value)}
                >
                  <option value="">Chọn phòng chuyển…</option>
                  {availableRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      P.{r.number} ({ROOM_TYPE_LABELS[r.type]})
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!targetRoomId}
                  onClick={handleMoveRoom}
                >
                  <ArrowRightLeft />
                  Chuyển phòng
                </Button>
              </div>

              <Button type="button" onClick={handleCheckoutClick}>
                <LogOut />
                Thanh toán & Check-out
              </Button>
            </div>
          </div>
        )}

        {room.status === "available" && (
          <div className="space-y-4">
            {!walkInOpen ? (
              <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                <p className="text-sm text-muted-foreground">
                  Phòng {room.number} hiện đang trống và đã kiểm tra vệ sinh.
                  Bạn có thể nhận khách vãng lai ngay hoặc chuyển trạng thái phòng.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={() => setWalkInOpen(true)}>
                    <LogIn />
                    Nhận phòng ngay (Walk-in)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleStatusUpdate("dirty")}
                  >
                    Đánh dấu cần dọn
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleStatusUpdate("out_of_order")}
                  >
                    <Wrench />
                    Khóa bảo trì
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleWalkInSubmit}
                className="space-y-3 rounded-xl border p-4"
              >
                <h3 className="font-semibold">
                  Check-in khách vãng lai · P.{room.number}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-medium">
                    Họ và tên khách *
                    <Input
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    Số điện thoại *
                    <Input
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="0901 234 567"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    CCCD / Hộ chiếu *
                    <Input
                      required
                      value={guestIdNumber}
                      onChange={(e) => setGuestIdNumber(e.target.value)}
                      placeholder="079092001234"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    Ngày trả phòng dự kiến *
                    <Input
                      type="date"
                      min={addDaysInputDate(today, 1)}
                      required
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">
                    Số khách
                    <Input
                      type="number"
                      min={1}
                      max={room.capacity}
                      value={guestsCount}
                      onChange={(e) =>
                        setGuestsCount(Math.max(1, Number(e.target.value) || 1))
                      }
                    />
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
                </div>
                <label className="grid gap-1 text-xs font-medium">
                  Ghi chú lễ tân
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Yêu cầu đặc biệt của khách…"
                  />
                </label>
                <div className="flex justify-end gap-2 border-t pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setWalkInOpen(false)}
                  >
                    Quay lại
                  </Button>
                  <Button type="submit">
                    <CheckCircle2 />
                    Xác nhận Check-in
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}

        {(room.status === "dirty" ||
          room.status === "cleaning" ||
          room.status === "out_of_order") && (
          <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
            <p className="text-sm">
              <strong>Ghi chú hiện tại:</strong>{" "}
              {room.note || "Không có ghi chú."}
            </p>
            <label className="grid gap-1 text-xs font-medium">
              Cập nhật ghi chú phòng (tùy chọn)
              <Input
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Nhập lý do bảo trì hoặc ghi chú dọn phòng…"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                onClick={() => handleStatusUpdate("available")}
              >
                <CheckCircle2 />
                Mở lại phòng sạch (Available)
              </Button>
              {room.status !== "cleaning" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleStatusUpdate("cleaning")}
                >
                  Đánh dấu đang dọn
                </Button>
              )}
              {room.status !== "out_of_order" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleStatusUpdate("out_of_order")}
                >
                  <Wrench />
                  Khóa bảo trì (OOO)
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
