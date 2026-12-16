import { useState } from "react"
import {
  CheckCircle2,
  Clock,
  Coffee,
  ReceiptText,
  Search,
  Trash2,
  Utensils,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import {
  KpiCard,
  PmsConnectionBanner,
  Select,
  StatusBadge,
} from "@/core/components/pms-ui"
import { usePmsStatus } from "@/core/pms/store"
import {
  SERVICE_CATEGORY_LABELS,
  formatCurrency,
  formatDateTime,
} from "@/core/pms/format"
import type { ServiceCategory } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import { ChargeToRoomForm } from "../components/charge-to-room-form"
import { useFolioServices } from "../hooks/use-folio-services"

export default function FolioServicesPage({ title }: ModulePageProps) {
  const [category, setCategory] = useState<ServiceCategory | "all">("all")
  const [settled, setSettled] = useState<"all" | "unsettled" | "settled">(
    "all"
  )
  const [search, setSearch] = useState("")

  const pmsStatus = usePmsStatus()
  const { summary, charges, activeReservations, serviceCatalog, actions } =
    useFolioServices({ category, settled, search })

  async function handleRemoveCharge(chargeId: string, serviceName: string) {
    try {
      await actions.removeFolioCharge(chargeId)
      toast.success(`Đã hủy khoản ghi nợ "${serviceName}".`)
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không thể hủy khoản mục."
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
          PMS / Dịch vụ phụ trợ & Folio
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ghi nhận tiêu dùng Minibar, Giặt ủi, Spa, Nhà hàng và Đưa đón sân bay
          trực tiếp vào hóa đơn phòng (Charge to Room).
        </p>
      </div>

      <PmsConnectionBanner
        loading={pmsStatus.loading}
        error={pmsStatus.error}
        initialized={pmsStatus.initialized}
        onRetry={() => void pmsStatus.reload()}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Chờ quyết toán lúc Check-out"
          value={formatCurrency(summary.unsettledAmount)}
          subtitle="Đang treo trên Folio khách"
          icon={<Clock className="size-5" />}
          accentClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
        />
        <KpiCard
          title="Đã quyết toán"
          value={formatCurrency(summary.settledAmount)}
          subtitle="Đã thu qua Master Folio"
          icon={<CheckCircle2 className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
        <KpiCard
          title="Tổng lượt dịch vụ"
          value={summary.totalCharges}
          subtitle={`${serviceCatalog.length} dịch vụ trong bảng giá`}
          icon={<Utensils className="size-5" />}
        />
        <KpiCard
          title="Phòng đang mở Folio"
          value={summary.activeRoomsCount}
          subtitle="Phòng đang có khách lưu trú"
          icon={<Coffee className="size-5" />}
          accentClassName="bg-sky-500/15 text-sky-700 dark:text-sky-300"
        />
      </div>

      <div className="mb-5">
        <ChargeToRoomForm
          activeReservations={activeReservations}
          serviceCatalog={serviceCatalog}
          onCharge={async (input) => {
            await actions.addFolioCharge(input)
            toast.success("Đã ghi nợ dịch vụ vào hóa đơn phòng.")
          }}
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_4px_rgb(15_23_42/0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "Tất cả trạng thái"],
              ["unsettled", "Chưa thanh toán"],
              ["settled", "Đã quyết toán"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSettled(val)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                settled === val
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Lọc theo nhóm dịch vụ"
            className="w-44"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ServiceCategory | "all")
            }
          >
            <option value="all">Tất cả nhóm dịch vụ</option>
            {(Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map(
              (key) => (
                <option key={key} value={key}>
                  {SERVICE_CATEGORY_LABELS[key]}
                </option>
              )
            )}
          </Select>

          <div className="relative w-60">
            <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Tìm khoản ghi nợ"
              className="pl-8"
              placeholder="Số phòng, tên dịch vụ…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {charges.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <ReceiptText className="mx-auto mb-3 size-8 text-muted-foreground" />
          <h2 className="font-medium">Chưa có khoản phát sinh phù hợp</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Hãy dùng biểu mẫu phía trên để ghi nợ dịch vụ vào phòng đang lưu
            trú.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Phòng</th>
                <th className="px-4 py-3 font-medium">Dịch vụ & Nhóm</th>
                <th className="px-4 py-3 text-right font-medium">SL × Đơn giá</th>
                <th className="px-4 py-3 text-right font-medium">Thành tiền</th>
                <th className="px-4 py-3 font-medium">Thời gian</th>
                <th className="px-4 py-3 font-medium">Thanh toán</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {charges.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3.5 font-semibold whitespace-nowrap">
                    P.{item.roomNumber}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium">{item.serviceName}</div>
                    <div className="text-xs text-muted-foreground">
                      {SERVICE_CATEGORY_LABELS[item.category]}
                      {item.note ? ` · ${item.note}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted-foreground">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap">
                    {formatCurrency(item.totalAmount)}
                  </td>
                  <td className="px-4 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                    {formatDateTime(item.chargedAt)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <StatusBadge
                      label={item.settled ? "Đã quyết toán" : "Ghi nợ phòng"}
                      className={
                        item.settled
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }
                    />
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {!item.settled && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-destructive"
                        aria-label={`Hủy khoản ${item.serviceName} phòng ${item.roomNumber}`}
                        onClick={() =>
                          handleRemoveCharge(item.id, item.serviceName)
                        }
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
