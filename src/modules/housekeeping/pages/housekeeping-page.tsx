import { useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Play,
  Plus,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import {
  KpiCard,
  PmsConnectionBanner,
  Select,
  StatusBadge,
} from "@/core/components/pms-ui"
import { usePmsStatus } from "@/core/pms/store"
import {
  HOUSEKEEPING_PRIORITY_META,
  HOUSEKEEPING_STATUS_META,
  HOUSEKEEPING_TYPE_LABELS,
  formatDateTime,
} from "@/core/pms/format"
import type { HousekeepingTaskStatus } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import { TaskFormDialog } from "../components/task-form-dialog"
import {
  HOUSEKEEPING_STAFF,
  useHousekeeping,
} from "../hooks/use-housekeeping"

const STATUS_TABS: Array<{
  value: HousekeepingTaskStatus | "all"
  label: string
}> = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xử lý" },
  { value: "in_progress", label: "Đang thực hiện" },
  { value: "completed", label: "Đã dọn xong" },
  { value: "inspected", label: "Đã nghiệm thu" },
]

export default function HousekeepingPage({ title }: ModulePageProps) {
  const [statusFilter, setStatusFilter] = useState<
    HousekeepingTaskStatus | "all"
  >("all")
  const [floorFilter, setFloorFilter] = useState("all")
  const [consumeAmenities, setConsumeAmenities] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)

  const pmsStatus = usePmsStatus()
  const { summary, tasks, floors, rooms, actions } = useHousekeeping(
    statusFilter,
    floorFilter
  )

  async function handleAdvance(
    taskId: string,
    roomNumber: string,
    nextStatus: HousekeepingTaskStatus,
    assignedTo?: string
  ) {
    try {
      await actions.advanceHousekeepingTask(
        taskId,
        nextStatus,
        assignedTo,
        consumeAmenities
      )
      if (nextStatus === "in_progress") {
        toast.info(`Phòng ${roomNumber} đang được dọn dẹp.`)
      } else if (nextStatus === "completed") {
        toast.success(
          `Đã dọn xong P.${roomNumber}. Phòng đã mở lại trạng thái Trống sạch${
            consumeAmenities ? " & tự động xuất định mức vật tư" : ""
          }.`
        )
      } else if (nextStatus === "inspected") {
        toast.success(`Đã nghiệm thu vệ sinh P.${roomNumber}.`)
      }
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không cập nhật được tiến độ."
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Vận hành Buồng phòng
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Phân công ca dọn phòng và đồng bộ trạng thái Trống sạch về Sơ đồ
            phòng cùng định mức xuất kho vật tư tiêu hao.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Phân công dọn phòng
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
          title="Phiếu chờ dọn"
          value={summary.pending}
          subtitle="Cần nhân viên tiếp nhận"
          icon={<Clock className="size-5" />}
          accentClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
        />
        <KpiCard
          title="Đang thực hiện"
          value={summary.inProgress}
          subtitle="Nhân viên đang dọn trong phòng"
          icon={<Sparkles className="size-5" />}
          accentClassName="bg-sky-500/15 text-sky-700 dark:text-sky-300"
        />
        <KpiCard
          title="Nhiệm vụ khẩn cấp"
          value={summary.urgent}
          subtitle="Phòng check-out cần bàn giao gấp"
          icon={<AlertTriangle className="size-5" />}
          accentClassName="bg-rose-500/15 text-rose-700 dark:text-rose-300"
        />
        <KpiCard
          title="Đã hoàn thành"
          value={summary.completed}
          subtitle={`Tổng ${summary.total} phiếu công việc`}
          icon={<CheckCircle2 className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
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

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={consumeAmenities}
              onChange={(e) => setConsumeAmenities(e.target.checked)}
            />
            Tự động trừ kho vật tư khi dọn xong
          </label>
          <Select
            aria-label="Lọc theo tầng"
            className="w-32"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
          >
            <option value="all">Tất cả tầng</option>
            {floors.map((fl) => (
              <option key={fl} value={String(fl)}>
                Tầng {fl}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center">
          <Sparkles className="mx-auto mb-3 size-8 text-muted-foreground" />
          <h2 className="font-medium">Không có nhiệm vụ buồng phòng</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tất cả các phòng theo bộ lọc hiện tại đã hoàn tất.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Phòng</th>
                <th className="px-4 py-3 font-medium">Loại & Ghi chú</th>
                <th className="px-4 py-3 font-medium">Ưu tiên</th>
                <th className="px-4 py-3 font-medium">Nhân viên phụ trách</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 font-medium">Thời gian</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tasks.map((task) => {
                const priorityMeta = HOUSEKEEPING_PRIORITY_META[task.priority]
                const statusMeta = HOUSEKEEPING_STATUS_META[task.status]
                return (
                  <tr
                    key={task.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-semibold">P.{task.roomNumber}</div>
                      <div className="text-xs text-muted-foreground">
                        Tầng {task.floor}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <div className="font-medium">
                        {HOUSEKEEPING_TYPE_LABELS[task.type]}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {task.notes || "Không có ghi chú"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={priorityMeta.label}
                        className={priorityMeta.badgeClass}
                      />
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Select
                        aria-label={`Phân công nhân viên phòng ${task.roomNumber}`}
                        className="w-44"
                        value={task.assignedTo}
                        disabled={
                          task.status === "completed" ||
                          task.status === "inspected"
                        }
                        onChange={(e) =>
                          void actions.advanceHousekeepingTask(
                            task.id,
                            task.status,
                            e.target.value,
                            false
                          )
                        }
                      >
                        <option value="Chưa phân công">Chưa phân công</option>
                        {HOUSEKEEPING_STAFF.map((staff) => (
                          <option key={staff} value={staff}>
                            {staff}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge
                        label={statusMeta.label}
                        className={statusMeta.badgeClass}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                      <div>Tạo: {formatDateTime(task.createdAt)}</div>
                      {task.completedAt && (
                        <div>Xong: {formatDateTime(task.completedAt)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        {task.status === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleAdvance(
                                task.id,
                                task.roomNumber,
                                "in_progress"
                              )
                            }
                          >
                            <Play />
                            Bắt đầu dọn
                          </Button>
                        )}
                        {(task.status === "pending" ||
                          task.status === "in_progress") && (
                          <Button
                            size="sm"
                            onClick={() =>
                              handleAdvance(
                                task.id,
                                task.roomNumber,
                                "completed"
                              )
                            }
                          >
                            <CheckCircle2 />
                            Hoàn tất
                          </Button>
                        )}
                        {task.status === "completed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleAdvance(
                                task.id,
                                task.roomNumber,
                                "inspected"
                              )
                            }
                          >
                            <ClipboardCheck />
                            Nghiệm thu
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <TaskFormDialog
        key={createOpen ? "open" : "closed"}
        open={createOpen}
        rooms={rooms}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (input) => {
          await actions.createHousekeepingTask(input)
          toast.success("Đã tạo phiếu phân công dọn phòng.")
        }}
      />
    </section>
  )
}
