import { useState } from "react"
import {
  BedDouble,
  CheckCircle2,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { KpiCard, PmsConnectionBanner, Select } from "@/core/components/pms-ui"
import { usePmsStatus } from "@/core/pms/store"
import { ROOM_STATUS_META, ROOM_TYPE_LABELS } from "@/core/pms/format"
import type { RoomStatus, RoomType } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import { RoomCard } from "../components/room-card"
import { RoomDetailDialog } from "../components/room-detail-dialog"
import { useRoomMatrix } from "../hooks/use-room-matrix"

const STATUS_OPTIONS: Array<{ value: RoomStatus | "all"; label: string }> = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "available", label: "Trống sẵn sàng" },
  { value: "occupied", label: "Đang có khách" },
  { value: "dirty", label: "Chờ dọn phòng" },
  { value: "cleaning", label: "Đang dọn dẹp" },
  { value: "out_of_order", label: "Đang bảo trì" },
]

export default function RoomMatrixPage({ title }: ModulePageProps) {
  const [search, setSearch] = useState("")
  const [floor, setFloor] = useState("all")
  const [type, setType] = useState<RoomType | "all">("all")
  const [status, setStatus] = useState<RoomStatus | "all">("all")
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)

  const pmsStatus = usePmsStatus()
  const {
    summary,
    floors,
    groupedByFloor,
    availableTargetRooms,
    serviceCatalog,
    actions,
  } = useRoomMatrix({ search, floor, type, status })

  const selectedContext = selectedRoomId
    ? groupedByFloor
        .flatMap(([, items]) => items)
        .find((item) => item.room.id === selectedRoomId) ?? null
    : null

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Tiền sảnh & Điều hành phòng
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Theo dõi trạng thái phòng theo thời gian thực, thao tác Check-in,
            ghi nợ dịch vụ và chuyển phòng trực tiếp trên sơ đồ tầng.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={pmsStatus.saving}
          onClick={() => {
            void actions
              .resetDemoData()
              .then(() => {
                setSelectedRoomId(null)
                toast.success("Đã khôi phục dữ liệu mẫu trên MongoDB.")
              })
              .catch((cause: unknown) => {
                toast.error(
                  cause instanceof Error
                    ? cause.message
                    : "Không khôi phục được dữ liệu."
                )
              })
          }}
        >
          <RotateCcw />
          Khôi phục dữ liệu mẫu
        </Button>
      </div>

      <PmsConnectionBanner
        loading={pmsStatus.loading}
        error={pmsStatus.error}
        initialized={pmsStatus.initialized}
        onRetry={() => void pmsStatus.reload()}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          title="Tổng số phòng"
          value={summary.total}
          subtitle="4 tầng · 4 hạng phòng"
          icon={<BedDouble className="size-5" />}
        />
        <KpiCard
          title="Trống sẵn sàng"
          value={summary.available}
          subtitle="Sẵn sàng đón khách"
          icon={<CheckCircle2 className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
        <KpiCard
          title="Đang có khách"
          value={summary.occupied}
          subtitle={`Công suất ${Math.round((summary.occupied / Math.max(1, summary.total)) * 100)}%`}
          icon={<UserCheck className="size-5" />}
          accentClassName="bg-rose-500/15 text-rose-700 dark:text-rose-300"
        />
        <KpiCard
          title="Chờ dọn / Đang dọn"
          value={summary.dirty + summary.cleaning}
          subtitle={`${summary.dirty} chờ dọn · ${summary.cleaning} đang dọn`}
          icon={<Sparkles className="size-5" />}
          accentClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
        />
        <KpiCard
          title="Khóa bảo trì (OOO)"
          value={summary.out_of_order}
          subtitle="Tạm ngưng phục vụ"
          icon={<Wrench className="size-5" />}
          accentClassName="bg-zinc-500/15 text-zinc-700 dark:text-zinc-300"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_4px_rgb(15_23_42/0.03)]">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(ROOM_STATUS_META) as RoomStatus[]).map((key) => {
            const meta = ROOM_STATUS_META[key]
            const active = status === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatus(active ? "all" : key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className={`size-2 rounded-full ${meta.dotClass}`} />
                {meta.label} ({summary[key]})
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Tìm phòng hoặc tên khách"
              className="pl-8"
              placeholder="Số phòng, tên khách, mã…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            aria-label="Lọc theo tầng"
            className="w-32"
            value={floor}
            onChange={(e) => setFloor(e.target.value)}
          >
            <option value="all">Tất cả tầng</option>
            {floors.map((fl) => (
              <option key={fl} value={String(fl)}>
                Tầng {fl}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Lọc theo hạng phòng"
            className="w-36"
            value={type}
            onChange={(e) => setType(e.target.value as RoomType | "all")}
          >
            <option value="all">Tất cả hạng</option>
            {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((key) => (
              <option key={key} value={key}>
                {ROOM_TYPE_LABELS[key]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Lọc theo trạng thái"
            className="w-40"
            value={status}
            onChange={(e) => setStatus(e.target.value as RoomStatus | "all")}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {groupedByFloor.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <BedDouble className="mx-auto mb-3 size-8 text-muted-foreground" />
          <h2 className="font-medium">Không tìm thấy phòng phù hợp</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Thử thay đổi bộ lọc tầng, hạng phòng hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByFloor.map(([floorNum, rooms]) => (
            <div key={floorNum} className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h2 className="text-base font-semibold">
                  Tầng {floorNum}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    ({rooms.length} phòng)
                  </span>
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {rooms.map((entry) => (
                  <RoomCard
                    key={entry.room.id}
                    item={entry}
                    onSelect={setSelectedRoomId}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <RoomDetailDialog
        key={selectedContext?.room.id ?? "closed"}
        context={selectedContext}
        availableRooms={availableTargetRooms.filter(
          (r) => r.id !== selectedContext?.room.id
        )}
        serviceCatalog={serviceCatalog}
        onClose={() => setSelectedRoomId(null)}
        onWalkInCheckIn={(input) =>
          actions.createReservation({
            ...input,
            source: "walk_in",
            immediateCheckIn: true,
          })
        }
        onCheckOut={(resId) => actions.checkOutReservation(resId)}
        onMoveRoom={(resId, targetId) => actions.moveRoom(resId, targetId)}
        onAddCharge={(input) => actions.addFolioCharge(input)}
        onChangeStatus={(roomId, nextStatus, note) =>
          actions.updateRoomStatus(roomId, nextStatus, note)
        }
      />
    </section>
  )
}
