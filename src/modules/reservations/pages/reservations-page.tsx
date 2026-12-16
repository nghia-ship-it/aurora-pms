import { useState } from "react"
import {
  CalendarCheck2,
  CreditCard,
  Plus,
  Search,
  UserCheck,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { KpiCard, PmsConnectionBanner } from "@/core/components/pms-ui"
import { usePmsStatus } from "@/core/pms/store"
import { formatCurrency } from "@/core/pms/format"
import type { ReservationStatus } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import { BookingFormDialog } from "../components/booking-form-dialog"
import { CheckoutFolioDialog } from "../components/checkout-folio-dialog"
import { ReservationsTable } from "../components/reservations-table"
import {
  useReservations,
  type ReservationWithFolio,
} from "../hooks/use-reservations"

const STATUS_TABS: Array<{ value: ReservationStatus | "all"; label: string }> =
  [
    { value: "all", label: "Tất cả" },
    { value: "checked_in", label: "Đang lưu trú" },
    { value: "confirmed", label: "Đã xác nhận" },
    { value: "checked_out", label: "Đã trả phòng" },
    { value: "cancelled", label: "Đã hủy" },
  ]

export default function ReservationsPage({ title }: ModulePageProps) {
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">(
    "all"
  )
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [folioItem, setFolioItem] = useState<ReservationWithFolio | null>(null)

  const pmsStatus = usePmsStatus()
  const { summary, items, rooms, actions } = useReservations(
    statusFilter,
    search
  )

  async function handleCheckIn(reservationId: string) {
    try {
      await actions.checkInReservation(reservationId)
      toast.success("Đã Check-in và cập nhật sơ đồ phòng.")
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không thể Check-in."
      )
    }
  }

  async function handleCheckOut(reservationId: string) {
    try {
      await actions.checkOutReservation(reservationId)
      setFolioItem(null)
      toast.success(
        "Đã thanh toán, Check-out và tạo nhiệm vụ dọn phòng cho Buồng phòng."
      )
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không thể Check-out."
      )
    }
  }

  async function handleCancel(reservationId: string) {
    try {
      await actions.cancelReservation(reservationId)
      toast.success("Đã hủy đặt phòng.")
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không thể hủy đặt phòng."
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Lễ tân & Hồ sơ lưu trú
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tiếp nhận đặt phòng, kiểm tra trùng lịch, làm thủ tục Check-in và
            quyết toán hóa đơn tổng (Master Folio).
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Tạo đặt phòng mới
        </Button>
      </div>

      <PmsConnectionBanner
        loading={pmsStatus.loading}
        error={pmsStatus.error}
        initialized={pmsStatus.initialized}
        onRetry={() => void pmsStatus.reload()}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Đang lưu trú"
          value={summary.checkedIn}
          subtitle="Khách đang ở tại khách sạn"
          icon={<UserCheck className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
        <KpiCard
          title="Đã xác nhận"
          value={summary.confirmed}
          subtitle="Chờ khách làm thủ tục Check-in"
          icon={<CalendarCheck2 className="size-5" />}
          accentClassName="bg-sky-500/15 text-sky-700 dark:text-sky-300"
        />
        <KpiCard
          title="Tổng tiền cọc đang giữ"
          value={formatCurrency(summary.totalDeposits)}
          subtitle="Khách đang ở & đặt trước"
          icon={<CreditCard className="size-5" />}
        />
        <KpiCard
          title="Đã hoàn tất trả phòng"
          value={summary.checkedOut}
          subtitle={`Tổng ${summary.total} hồ sơ`}
          icon={<Users className="size-5" />}
          accentClassName="bg-zinc-500/15 text-zinc-700 dark:text-zinc-300"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_4px_rgb(15_23_42/0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Tìm đặt phòng"
            className="pl-8"
            placeholder="Mã booking, tên khách, SĐT, phòng…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <CalendarCheck2 className="mx-auto mb-3 size-8 text-muted-foreground" />
          <h2 className="font-medium">Không có hồ sơ đặt phòng phù hợp</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Thử đổi bộ lọc trạng thái hoặc tạo mới đặt phòng.
          </p>
        </div>
      ) : (
        <ReservationsTable
          items={items}
          onCheckIn={handleCheckIn}
          onOpenFolio={setFolioItem}
          onCancel={handleCancel}
        />
      )}

      <BookingFormDialog
        key={createOpen ? "open" : "closed"}
        open={createOpen}
        rooms={rooms}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (input) => {
          await actions.createReservation(input)
          toast.success(
            input.immediateCheckIn
              ? "Đã tạo hồ sơ và Check-in thành công."
              : "Đã tạo đặt phòng mới thành công."
          )
        }}
      />

      <CheckoutFolioDialog
        item={folioItem}
        onClose={() => setFolioItem(null)}
        onConfirmCheckout={handleCheckOut}
      />
    </section>
  )
}
