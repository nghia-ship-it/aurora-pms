import { useState } from "react"
import { Archive, CheckCircle2, PackageCheck, Plus, Search } from "lucide-react"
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
import {
  KpiCard,
  PmsConnectionBanner,
  StatusBadge,
} from "@/core/components/pms-ui"
import { usePmsStatus } from "@/core/pms/store"
import { LOST_FOUND_STATUS_META, formatDate } from "@/core/pms/format"
import type { LostAndFoundItem, LostAndFoundStatus } from "@/core/pms/types"
import type { ModulePageProps } from "@/core/types/module"
import { LostFoundDialog } from "../components/lost-found-dialog"
import { useLostAndFound } from "../hooks/use-housekeeping"

export default function LostFoundPage({ title }: ModulePageProps) {
  const [statusFilter, setStatusFilter] = useState<LostAndFoundStatus | "all">(
    "all"
  )
  const [search, setSearch] = useState("")
  const [createOpen, setCreateOpen] = useState(false)
  const [returningItem, setReturningItem] = useState<LostAndFoundItem | null>(
    null
  )
  const [claimantName, setClaimantName] = useState("")

  const pmsStatus = usePmsStatus()
  const { items, rooms, totalCount, storedCount, returnedCount, actions } =
    useLostAndFound(statusFilter, search)

  async function handleConfirmReturn() {
    if (!returningItem) return
    if (!claimantName.trim()) {
      toast.error("Vui lòng nhập tên người nhận lại tài sản.")
      return
    }
    try {
      await actions.updateLostFoundStatus(
        returningItem.id,
        "returned",
        claimantName
      )
      toast.success(`Đã bàn giao "${returningItem.itemName}" cho khách.`)
      setReturningItem(null)
      setClaimantName("")
    } catch (cause: unknown) {
      toast.error(
        cause instanceof Error ? cause.message : "Không cập nhật được hồ sơ."
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Buồng phòng · Lost & Found
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý tài sản khách để quên, vị trí lưu kho và xác nhận ký nhận
            trả khách.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Ghi nhận đồ thất lạc
        </Button>
      </div>

      <PmsConnectionBanner
        loading={pmsStatus.loading}
        error={pmsStatus.error}
        initialized={pmsStatus.initialized}
        onRetry={() => void pmsStatus.reload()}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <KpiCard
          title="Tổng hồ sơ đồ thất lạc"
          value={totalCount}
          icon={<Archive className="size-5" />}
        />
        <KpiCard
          title="Đang lưu kho bảo quản"
          value={storedCount}
          icon={<PackageCheck className="size-5" />}
          accentClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
        />
        <KpiCard
          title="Đã trả lại khách"
          value={returnedCount}
          icon={<CheckCircle2 className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_4px_rgb(15_23_42/0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "Tất cả"],
              ["stored", "Đang lưu kho"],
              ["returned", "Đã trả khách"],
              ["disposed", "Đã xử lý"],
            ] as Array<[LostAndFoundStatus | "all", string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === val
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Tìm đồ thất lạc"
            className="pl-8"
            placeholder="Tên vật phẩm, số phòng, người nhận…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Vật phẩm & Mô tả</th>
              <th className="px-4 py-3 font-medium">Vị trí / Phòng</th>
              <th className="px-4 py-3 font-medium">Người nhặt & Ngày</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              <th className="px-4 py-3 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => {
              const meta = LOST_FOUND_STATUS_META[item.status]
              return (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="max-w-sm px-4 py-3.5">
                    <div className="font-medium">{item.itemName}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.description}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium">{item.foundLocation}</div>
                    <div className="text-xs text-muted-foreground">
                      Phòng: {item.roomNumber}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div>{item.foundBy}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(item.foundDate)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <StatusBadge label={meta.label} className={meta.badgeClass} />
                    {item.claimedBy && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        Người nhận: {item.claimedBy}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {item.status === "stored" && (
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          onClick={() => {
                            setReturningItem(item)
                            setClaimantName("")
                          }}
                        >
                          Bàn giao khách
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            void actions
                              .updateLostFoundStatus(item.id, "disposed")
                              .then(() =>
                                toast.info(
                                  "Đã chuyển trạng thái thanh lý/xử lý."
                                )
                              )
                          }}
                        >
                          Thanh lý
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <LostFoundDialog
        key={createOpen ? "open" : "closed"}
        open={createOpen}
        rooms={rooms}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (input) => {
          await actions.createLostFoundItem(input)
          toast.success("Đã lưu ghi nhận đồ thất lạc.")
        }}
      />

      <Dialog
        open={returningItem !== null}
        onOpenChange={(open) => !open && setReturningItem(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận bàn giao tài sản</DialogTitle>
            <DialogDescription>
              Ghi nhận thông tin khách nhận lại “{returningItem?.itemName}”.
            </DialogDescription>
          </DialogHeader>
          <label className="grid gap-1 text-xs font-medium">
            Họ tên khách nhận *
            <Input
              autoFocus
              value={claimantName}
              onChange={(e) => setClaimantName(e.target.value)}
              placeholder="Nhập tên khách hoặc người được ủy quyền"
            />
          </label>
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setReturningItem(null)}
            >
              Hủy
            </Button>
            <Button type="button" onClick={handleConfirmReturn}>
              Xác nhận đã trả
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
