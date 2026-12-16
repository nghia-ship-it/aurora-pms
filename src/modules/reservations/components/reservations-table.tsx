import { LogIn, LogOut, ReceiptText, XCircle } from "lucide-react"
import { Button } from "@/core/components/ui/button"
import { StatusBadge } from "@/core/components/pms-ui"
import {
  BOOKING_SOURCE_LABELS,
  RESERVATION_STATUS_META,
  formatCurrency,
  formatDate,
} from "@/core/pms/format"
import type { ReservationWithFolio } from "../hooks/use-reservations"

interface ReservationsTableProps {
  items: ReservationWithFolio[]
  onCheckIn: (reservationId: string) => void
  onOpenFolio: (item: ReservationWithFolio) => void
  onCancel: (reservationId: string) => void
}

export function ReservationsTable({
  items,
  onCheckIn,
  onOpenFolio,
  onCancel,
}: ReservationsTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-[0_2px_8px_rgb(15_23_42/0.04)]">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Mã & Phòng</th>
            <th className="px-4 py-3 font-medium">Khách hàng</th>
            <th className="px-4 py-3 font-medium">Thời gian lưu trú</th>
            <th className="px-4 py-3 font-medium">Nguồn</th>
            <th className="px-4 py-3 text-right font-medium">Folio / Còn lại</th>
            <th className="px-4 py-3 font-medium">Trạng thái</th>
            <th className="px-4 py-3 text-right font-medium">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {items.map((entry) => {
            const {
              reservation,
              nights,
              servicesTotal,
              grandTotal,
              balanceDue,
            } = entry
            const meta = RESERVATION_STATUS_META[reservation.status]

            return (
              <tr
                key={reservation.id}
                className="transition-colors hover:bg-muted/30"
              >
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div className="font-semibold">P.{reservation.roomNumber}</div>
                  <div className="text-xs text-muted-foreground">
                    {reservation.code}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <div className="font-medium">{reservation.guestName}</div>
                  <div className="text-xs text-muted-foreground">
                    {reservation.guestPhone} · {reservation.guestIdNumber}
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <div>
                    {formatDate(reservation.checkInDate)} →{" "}
                    {formatDate(reservation.checkOutDate)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {nights} đêm · {reservation.guestsCount} khách
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                  {BOOKING_SOURCE_LABELS[reservation.source]}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="font-medium">{formatCurrency(grandTotal)}</div>
                  <div className="text-xs text-muted-foreground">
                    {servicesTotal > 0
                      ? `DV: ${formatCurrency(servicesTotal)} · `
                      : ""}
                    Còn: {formatCurrency(balanceDue)}
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap">
                  <StatusBadge label={meta.label} className={meta.badgeClass} />
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="flex justify-end gap-1">
                    {reservation.status === "confirmed" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => onCheckIn(reservation.id)}
                        >
                          <LogIn />
                          Check-in
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          className="text-destructive"
                          aria-label={`Hủy đặt phòng ${reservation.code}`}
                          onClick={() => onCancel(reservation.id)}
                        >
                          <XCircle />
                        </Button>
                      </>
                    )}
                    {reservation.status === "checked_in" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenFolio(entry)}
                      >
                        <LogOut />
                        Check-out
                      </Button>
                    )}
                    {(reservation.status === "checked_out" ||
                      reservation.status === "cancelled") && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Xem hóa đơn ${reservation.code}`}
                        onClick={() => onOpenFolio(entry)}
                      >
                        <ReceiptText />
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
  )
}
