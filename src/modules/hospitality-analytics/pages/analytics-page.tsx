import {
  BedDouble,
  Download,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/core/components/ui/button"
import { KpiCard, PmsConnectionBanner } from "@/core/components/pms-ui"
import { formatCurrency } from "@/core/pms/format"
import { usePmsStatus } from "@/core/pms/store"
import type { ModulePageProps } from "@/core/types/module"
import { useHospitalityAnalytics } from "../hooks/use-hospitality-analytics"

export default function AnalyticsPage({ title }: ModulePageProps) {
  const pmsStatus = usePmsStatus()
  const stats = useHospitalityAnalytics()

  function handleExportCsv() {
    const rows = [
      ["Chỉ số", "Giá trị"],
      ["Tỷ lệ lấp đầy (Occupancy %)", `${stats.occupancyRate.toFixed(1)}%`],
      ["Giá bán phòng bình quân (ADR)", String(Math.round(stats.adr))],
      ["Doanh thu trên phòng khả dụng (RevPAR)", String(Math.round(stats.revPar))],
      ["Doanh thu tiền phòng lũy kế", String(Math.round(stats.cumulativeRoomRevenue))],
      ["Doanh thu dịch vụ lũy kế", String(Math.round(stats.cumulativeServiceRevenue))],
      ["Tổng doanh thu", String(Math.round(stats.totalRevenue))],
    ]
    const csv = "\uFEFF" + rows.map((row) => row.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `pms-analytics-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Đã xuất báo cáo chỉ số kinh doanh (CSV).")
  }

  const roomRevShare =
    stats.totalRevenue > 0
      ? (stats.cumulativeRoomRevenue / stats.totalRevenue) * 100
      : 0
  const serviceRevShare =
    stats.totalRevenue > 0 ? 100 - roomRevShare : 0

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            PMS / Quản trị Doanh thu & KPI Khách sạn
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Đo lường các chỉ số chuẩn quốc tế ngành lưu trú: Occupancy Rate,
            ADR, RevPAR và cơ cấu doanh thu phòng / dịch vụ theo thời gian thực.
          </p>
        </div>
        <Button variant="outline" onClick={handleExportCsv}>
          <Download />
          Xuất báo cáo CSV
        </Button>
      </div>

      <PmsConnectionBanner
        loading={pmsStatus.loading}
        error={pmsStatus.error}
        initialized={pmsStatus.initialized}
        onRetry={() => void pmsStatus.reload()}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Occupancy Rate (Tỷ lệ lấp đầy)"
          value={`${stats.occupancyRate.toFixed(1)}%`}
          subtitle={`${stats.occupiedCount}/${stats.sellableRooms} phòng khả dụng (${stats.outOfOrderRooms} bảo trì)`}
          icon={<Percent className="size-5" />}
          accentClassName="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
        />
        <KpiCard
          title="ADR (Giá phòng bình quân)"
          value={formatCurrency(stats.adr)}
          subtitle="Average Daily Rate hiện tại"
          icon={<BedDouble className="size-5" />}
          accentClassName="bg-sky-500/15 text-sky-700 dark:text-sky-300"
        />
        <KpiCard
          title="RevPAR (Doanh thu / Phòng)"
          value={formatCurrency(stats.revPar)}
          subtitle="Revenue Per Available Room"
          icon={<TrendingUp className="size-5" />}
        />
        <KpiCard
          title="Tổng doanh thu lũy kế"
          value={formatCurrency(stats.totalRevenue)}
          subtitle={`Phòng ${roomRevShare.toFixed(0)}% · Dịch vụ ${serviceRevShare.toFixed(0)}%`}
          icon={<Wallet className="size-5" />}
          accentClassName="bg-violet-500/15 text-violet-700 dark:text-violet-300"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <h2 className="text-base font-semibold">
            Công suất lấp đầy theo hạng phòng
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Phản ánh nhu cầu từng phân khúc phòng tại thời điểm hiện tại.
          </p>
          <div className="space-y-4">
            {stats.occupancyByType.map((row) => (
              <div key={row.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{row.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {row.occupied}/{row.total} phòng ({row.rate.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(100, row.rate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <h2 className="text-base font-semibold">
            Cơ cấu doanh thu Dịch vụ phụ trợ
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Tổng doanh thu dịch vụ:{" "}
            <strong>{formatCurrency(stats.cumulativeServiceRevenue)}</strong>
          </p>
          <div className="space-y-4">
            {stats.serviceByCategory.map((cat) => (
              <div key={cat.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{cat.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatCurrency(cat.amount)} ({cat.percent.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all"
                    style={{ width: `${Math.min(100, cat.percent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <h2 className="text-base font-semibold">
            Kênh đặt phòng (Booking Sources)
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Phân bổ số lượng hồ sơ hợp lệ theo từng kênh tiếp nhận.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {stats.sourceBreakdown.map((src) => (
              <div
                key={src.key}
                className="rounded-xl border bg-muted/20 p-3.5"
              >
                <div className="text-xs text-muted-foreground">
                  {src.label}
                </div>
                <div className="mt-1 text-xl font-bold">{src.count} hồ sơ</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
          <h2 className="text-base font-semibold">
            Top phòng đóng góp doanh thu cao nhất
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Tổng hợp doanh thu tiền phòng và dịch vụ ghi nợ theo từng phòng.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Phòng</th>
                  <th className="py-2 text-right font-medium">Tiền phòng</th>
                  <th className="py-2 text-right font-medium">Dịch vụ</th>
                  <th className="py-2 text-right font-medium">Tổng cộng</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {stats.topRooms.map((item) => (
                  <tr key={item.roomNumber}>
                    <td className="py-2.5 font-medium">
                      P.{item.roomNumber}{" "}
                      <span className="text-muted-foreground">
                        ({item.typeLabel})
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {formatCurrency(item.roomRev)}
                    </td>
                    <td className="py-2.5 text-right">
                      {formatCurrency(item.serviceRev)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-primary">
                      {formatCurrency(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
