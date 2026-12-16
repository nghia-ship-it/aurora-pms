import { useState, type FormEvent } from "react"
import { PlusCircle } from "lucide-react"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Select } from "@/core/components/pms-ui"
import { SERVICE_CATEGORY_LABELS, formatCurrency } from "@/core/pms/format"
import type {
  FolioChargeInput,
  Reservation,
  ServiceCatalogItem,
} from "@/core/pms/types"

interface ChargeToRoomFormProps {
  activeReservations: Reservation[]
  serviceCatalog: ServiceCatalogItem[]
  onCharge: (input: FolioChargeInput) => Promise<void>
}

export function ChargeToRoomForm({
  activeReservations,
  serviceCatalog,
  onCharge,
}: ChargeToRoomFormProps) {
  const [reservationId, setReservationId] = useState(
    activeReservations[0]?.id ?? ""
  )
  const [serviceId, setServiceId] = useState(serviceCatalog[0]?.id ?? "")
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  const selectedReservation =
    activeReservations.find((r) => r.id === reservationId) ??
    activeReservations[0]
  const selectedService =
    serviceCatalog.find((s) => s.id === serviceId) ?? serviceCatalog[0]
  const lineTotal = selectedService ? selectedService.unitPrice * quantity : 0

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!selectedReservation) {
      setError("Hiện chưa có phòng nào đang lưu trú để ghi nợ.")
      return
    }
    if (!selectedService) {
      setError("Vui lòng chọn dịch vụ.")
      return
    }
    try {
      await onCharge({
        reservationId: selectedReservation.id,
        serviceId: selectedService.id,
        quantity,
        note,
      })
      setQuantity(1)
      setNote("")
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Không ghi nợ được dịch vụ."
      )
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_8px_rgb(15_23_42/0.04)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          Ghi nợ dịch vụ vào phòng (Charge to Room)
        </h2>
        <span className="text-xs text-muted-foreground">
          Tạm tính khoản mục:{" "}
          <strong className="text-sm text-primary">
            {formatCurrency(lineTotal)}
          </strong>
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-[1.2fr_1.5fr_90px_1fr_auto]">
        <label className="grid gap-1 text-xs font-medium">
          Phòng đang lưu trú
          <Select
            value={selectedReservation?.id ?? ""}
            onChange={(e) => setReservationId(e.target.value)}
            disabled={activeReservations.length === 0}
          >
            {activeReservations.length === 0 ? (
              <option value="">Không có phòng đang ở</option>
            ) : (
              activeReservations.map((res) => (
                <option key={res.id} value={res.id}>
                  P.{res.roomNumber} · {res.guestName}
                </option>
              ))
            )}
          </Select>
        </label>

        <label className="grid gap-1 text-xs font-medium">
          Dịch vụ sử dụng
          <Select
            value={selectedService?.id ?? ""}
            onChange={(e) => setServiceId(e.target.value)}
          >
            {serviceCatalog.map((srv) => (
              <option key={srv.id} value={srv.id}>
                [{SERVICE_CATEGORY_LABELS[srv.category]}] {srv.name} —{" "}
                {formatCurrency(srv.unitPrice)}/{srv.unit}
              </option>
            ))}
          </Select>
        </label>

        <label className="grid gap-1 text-xs font-medium">
          Số lượng
          <Input
            type="number"
            min={1}
            max={100}
            value={quantity}
            onChange={(e) =>
              setQuantity(Math.max(1, Number(e.target.value) || 1))
            }
          />
        </label>

        <label className="grid gap-1 text-xs font-medium">
          Ghi chú bộ phận
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Bàn VIP, Minibar sáng…"
          />
        </label>

        <div className="flex items-end">
          <Button
            type="submit"
            className="w-full"
            disabled={activeReservations.length === 0}
          >
            <PlusCircle />
            Ghi nợ ngay
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
