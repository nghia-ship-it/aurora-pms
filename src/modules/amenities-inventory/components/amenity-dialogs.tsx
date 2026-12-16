import { useState, type FormEvent } from "react"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog"
import { Select } from "@/core/components/pms-ui"
import { AMENITY_CATEGORY_LABELS } from "@/core/pms/format"
import type {
  AmenityCategory,
  AmenityCreateInput,
  AmenityItem,
  Room,
} from "@/core/pms/types"

interface CreateAmenityDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (input: AmenityCreateInput) => Promise<void>
}

export function CreateAmenityDialog({
  open,
  onClose,
  onSubmit,
}: CreateAmenityDialogProps) {
  const [sku, setSku] = useState("")
  const [name, setName] = useState("")
  const [category, setCategory] = useState<AmenityCategory>("toiletries")
  const [unit, setUnit] = useState("Bộ")
  const [stock, setStock] = useState("50")
  const [minStock, setMinStock] = useState("20")
  const [unitCost, setUnitCost] = useState("15000")
  const [perRoomTurnover, setPerRoomTurnover] = useState("1")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!sku.trim() || !name.trim() || !unit.trim()) {
      setError("Vui lòng nhập đầy đủ mã SKU, tên vật tư và đơn vị tính.")
      return
    }
    try {
      await onSubmit({
        sku,
        name,
        category,
        unit,
        stock: Math.max(0, Number(stock) || 0),
        minStock: Math.max(0, Number(minStock) || 0),
        unitCost: Math.max(0, Number(unitCost) || 0),
        perRoomTurnover: Math.max(0, Number(perRoomTurnover) || 0),
      })
      onClose()
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Không thể thêm vật tư.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Thêm vật tư / đồ tiêu hao mới</DialogTitle>
          <DialogDescription>
            Khai báo định mức tồn kho tối thiểu và định mức xuất tự động khi
            dọn phòng.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">
              Mã SKU *
              <Input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="TOI-SOAP-07"
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Nhóm vật tư
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as AmenityCategory)}
              >
                {(Object.keys(AMENITY_CATEGORY_LABELS) as AmenityCategory[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {AMENITY_CATEGORY_LABELS[key]}
                    </option>
                  )
                )}
              </Select>
            </label>
          </div>
          <label className="grid gap-1 text-xs font-medium">
            Tên vật tư *
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Xà phòng tắm hữu cơ 30g"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-xs font-medium">
              Đơn vị tính *
              <Input
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Tồn ban đầu
              <Input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Ngưỡng cảnh báo
              <Input
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium">
              Đơn giá vốn (VNĐ)
              <Input
                type="number"
                min={0}
                step={500}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium">
              Định mức/lượt dọn phòng
              <Input
                type="number"
                min={0}
                value={perRoomTurnover}
                onChange={(e) => setPerRoomTurnover(e.target.value)}
              />
            </label>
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
            <Button type="submit">Lưu vật tư</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface StockMovementDialogProps {
  target: { item: AmenityItem; mode: "restock" | "issue" } | null
  rooms: Room[]
  onClose: () => void
  onSubmit: (payload: {
    amenityId: string
    mode: "restock" | "issue"
    quantity: number
    roomNumber: string
    note: string
  }) => Promise<void>
}

export function StockMovementDialog({
  target,
  rooms,
  onClose,
  onSubmit,
}: StockMovementDialogProps) {
  const [quantity, setQuantity] = useState("10")
  const [roomNumber, setRoomNumber] = useState(rooms[0]?.number ?? "101")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  if (!target) return null
  const { item, mode } = target

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty <= 0) {
      setError("Số lượng phải là số nguyên lớn hơn 0.")
      return
    }
    try {
      await onSubmit({
        amenityId: item.id,
        mode,
        quantity: qty,
        roomNumber: mode === "issue" ? roomNumber : "",
        note,
      })
      onClose()
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không thể cập nhật kho."
      )
    }
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "restock" ? "Nhập kho vật tư" : "Xuất kho buồng phòng"}
          </DialogTitle>
          <DialogDescription>
            {item.name} · Tồn hiện tại:{" "}
            <strong>
              {item.stock} {item.unit}
            </strong>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <label className="grid gap-1 text-xs font-medium">
            Số lượng ({item.unit}) *
            <Input
              type="number"
              min={1}
              required
              autoFocus
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          {mode === "issue" && (
            <label className="grid gap-1 text-xs font-medium">
              Xuất cho phòng / khu vực
              <Select
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.number}>
                    Phòng {r.number} (Tầng {r.floor})
                  </option>
                ))}
                <option value="Tầng buồng phòng">Kho tầng buồng phòng</option>
              </Select>
            </label>
          )}
          <label className="grid gap-1 text-xs font-medium">
            Ghi chú phiếu
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === "restock"
                  ? "Nhập hàng nhà cung cấp…"
                  : "Bổ sung theo yêu cầu khách…"
              }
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
            <Button type="submit">
              {mode === "restock" ? "Xác nhận nhập kho" : "Xác nhận xuất kho"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
