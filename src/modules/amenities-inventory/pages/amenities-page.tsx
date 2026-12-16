import { useState } from "react"
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  History,
  Package,
  Plus,
  Search,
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
  AMENITY_CATEGORY_LABELS,
  formatCurrency,
  formatDateTime,
} from "@/core/pms/format"
import type { AmenityCategory, AmenityItem } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import {
  CreateAmenityDialog,
  StockMovementDialog,
} from "../components/amenity-dialogs"
import { useAmenities } from "../hooks/use-amenities"

export default function AmenitiesPage({ title }: ModulePageProps) {
  const [tab, setTab] = useState<"stock" | "history">("stock")
  const [category, setCategory] = useState<AmenityCategory | "all">("all")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [movementTarget, setMovementTarget] = useState<{
    item: AmenityItem
    mode: "restock" | "issue"
  } | null>(null)

  const pmsStatus = usePmsStatus()
  const { summary, amenities, movements, rooms, actions } = useAmenities({
    category,
    lowStockOnly,
    search,
  })

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Kiểm soát Vật tư & Đồ tiêu hao
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý tồn kho khăn, ga giường, đồ dùng phòng tắm và cảnh báo định
            mức tối thiểu. Tự động ghi nhận xuất kho khi hoàn tất dọn phòng.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Thêm vật tư mới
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
          title="Tổng danh mục SKU"
          value={summary.totalSkus}
          subtitle="Vật tư buồng phòng & Linen"
          icon={<Package className="size-5" />}
        />
        <KpiCard
          title="Cảnh báo sắp hết hàng"
          value={summary.lowStockCount}
          subtitle="Dưới hoặc bằng ngưỡng an toàn"
          icon={<AlertTriangle className="size-5" />}
          accentClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
        />
        <KpiCard
          title="Tổng giá trị tồn kho"
          value={formatCurrency(summary.totalInventoryValue)}
          subtitle="Tính theo đơn giá vốn"
          icon={<Boxes className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
        <KpiCard
          title="Lịch sử biến động kho"
          value={summary.movementsCount}
          subtitle="Phiếu nhập / xuất tự động"
          icon={<History className="size-5" />}
          accentClassName="bg-sky-500/15 text-sky-700 dark:text-sky-300"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_4px_rgb(15_23_42/0.03)]">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "stock"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            Tồn kho hiện tại
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "history"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            Lịch sử Xuất – Nhập ({movements.length})
          </button>
        </div>

        {tab === "stock" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
              />
              Chỉ xem hàng sắp hết
            </label>
            <Select
              aria-label="Lọc nhóm vật tư"
              className="w-48"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as AmenityCategory | "all")
              }
            >
              <option value="all">Tất cả nhóm vật tư</option>
              {(Object.keys(AMENITY_CATEGORY_LABELS) as AmenityCategory[]).map(
                (key) => (
                  <option key={key} value={key}>
                    {AMENITY_CATEGORY_LABELS[key]}
                  </option>
                )
              )}
            </Select>
            <div className="relative w-56">
              <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Tìm vật tư"
                className="pl-8"
                placeholder="SKU hoặc tên vật tư…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {tab === "stock" ? (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">SKU & Vật tư</th>
                <th className="px-4 py-3 font-medium">Nhóm</th>
                <th className="px-4 py-3 text-right font-medium">Tồn kho</th>
                <th className="px-4 py-3 text-right font-medium">Ngưỡng min</th>
                <th className="px-4 py-3 text-right font-medium">
                  Định mức/phòng
                </th>
                <th className="px-4 py-3 font-medium">Cảnh báo</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {amenities.map((item) => {
                const isOut = item.stock === 0
                const isLow = item.stock <= item.minStock
                return (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3.5">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.sku} · {formatCurrency(item.unitCost)}/{item.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {AMENITY_CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold whitespace-nowrap">
                      {item.stock} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted-foreground">
                      {item.minStock} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted-foreground">
                      {item.perRoomTurnover} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={
                          isOut
                            ? "Hết hàng"
                            : isLow
                              ? "Sắp hết"
                              : "Đủ định mức"
                        }
                        className={
                          isOut
                            ? "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            : isLow
                              ? "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        }
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setMovementTarget({ item, mode: "restock" })
                          }
                        >
                          <ArrowDownToLine />
                          Nhập
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={item.stock === 0}
                          onClick={() =>
                            setMovementTarget({ item, mode: "issue" })
                          }
                        >
                          <ArrowUpFromLine />
                          Xuất
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Thời gian</th>
                <th className="px-4 py-3 font-medium">Vật tư</th>
                <th className="px-4 py-3 font-medium">Loại phiếu</th>
                <th className="px-4 py-3 text-right font-medium">Số lượng</th>
                <th className="px-4 py-3 font-medium">Phòng / Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {movements.map((mov) => (
                <tr key={mov.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                    {formatDateTime(mov.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-medium">{mov.amenityName}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge
                      label={mov.type === "restock" ? "Nhập kho" : "Xuất kho"}
                      className={
                        mov.type === "restock"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                    {mov.type === "restock" ? "+" : "-"}
                    {mov.quantity}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {mov.roomNumber ? `P.${mov.roomNumber} · ` : ""}
                    {mov.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateAmenityDialog
        key={createOpen ? "open" : "closed"}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (input) => {
          await actions.createAmenityItem(input)
          toast.success(`Đã thêm vật tư "${input.name}" vào kho.`)
        }}
      />

      <StockMovementDialog
        key={
          movementTarget
            ? `${movementTarget.item.id}-${movementTarget.mode}`
            : "closed"
        }
        target={movementTarget}
        rooms={rooms}
        onClose={() => setMovementTarget(null)}
        onSubmit={async (payload) => {
          if (payload.mode === "restock") {
            await actions.restockAmenity(
              payload.amenityId,
              payload.quantity,
              payload.note
            )
            toast.success(`Đã nhập thêm ${payload.quantity} vào kho.`)
          } else {
            await actions.issueAmenity(
              payload.amenityId,
              payload.quantity,
              payload.roomNumber,
              payload.note
            )
            toast.success(
              `Đã xuất ${payload.quantity} cho P.${payload.roomNumber}.`
            )
          }
        }}
      />
    </section>
  )
}
