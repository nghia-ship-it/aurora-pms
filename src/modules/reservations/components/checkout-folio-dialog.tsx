import { ReceiptText } from "lucide-react"
import { Button } from "@/core/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog"
import { formatCurrency, formatDate, formatDateTime } from "@/core/pms/format"
import type { ReservationWithFolio } from "../hooks/use-reservations"

interface CheckoutFolioDialogProps {
  item: ReservationWithFolio | null
  onClose: () => void
  onConfirmCheckout?: (reservationId: string) => void
}

export function CheckoutFolioDialog({
  item,
  onClose,
  onConfirmCheckout,
}: CheckoutFolioDialogProps) {
  if (!item) return null
  const {
    reservation,
    nights,
    roomTotal,
    charges,
    servicesTotal,
    grandTotal,
    balanceDue,
  } = item
  const canCheckOut =
    reservation.status === "checked_in" && Boolean(onConfirmCheckout)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="size-4 text-primary" />
            Hóa đơn tổng hợp (Master Folio) · P.{reservation.roomNumber}
          </DialogTitle>
          <DialogDescription>
            Mã hồ sơ {reservation.code} · Khách hàng {reservation.guestName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3.5 text-xs">
            <div>
              <span className="text-muted-foreground">Nhận phòng: </span>
              <strong>{formatDate(reservation.checkInDate)}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Trả phòng: </span>
              <strong>{formatDate(reservation.checkOutDate)}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">CCCD/Hộ chiếu: </span>
              <strong>{reservation.guestIdNumber}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Điện thoại: </span>
              <strong>{reservation.guestPhone}</strong>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Khoản mục</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">SL</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Đơn giá</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="px-3.5 py-2.5">
                    <div className="font-medium">
                      Tiền phòng P.{reservation.roomNumber}
                    </div>
                    <div className="text-muted-foreground">
                      {formatDate(reservation.checkInDate)} →{" "}
                      {formatDate(reservation.checkOutDate)}
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 text-right">{nights} đêm</td>
                  <td className="px-3.5 py-2.5 text-right">
                    {formatCurrency(reservation.nightlyRate)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-medium">
                    {formatCurrency(roomTotal)}
                  </td>
                </tr>
                {charges.map((chg) => (
                  <tr key={chg.id}>
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium">{chg.serviceName}</div>
                      <div className="text-muted-foreground">
                        {formatDateTime(chg.chargedAt)}
                        {chg.note ? ` · ${chg.note}` : ""}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">{chg.quantity}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      {formatCurrency(chg.unitPrice)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium">
                      {formatCurrency(chg.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-1.5 rounded-xl border bg-muted/20 p-3.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tổng tiền phòng</span>
              <span>{formatCurrency(roomTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tổng dịch vụ phát sinh</span>
              <span>{formatCurrency(servicesTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tổng phát sinh</span>
              <span className="font-medium">{formatCurrency(grandTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tiền đặt cọc đã thu</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                -{formatCurrency(reservation.deposit)}
              </span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>
                {reservation.status === "checked_out"
                  ? "Đã quyết toán"
                  : "Số tiền cần thanh toán"}
              </span>
              <span className="text-primary">{formatCurrency(balanceDue)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Đóng
            </Button>
            {canCheckOut && onConfirmCheckout && (
              <Button
                type="button"
                onClick={() => onConfirmCheckout(reservation.id)}
              >
                Xác nhận thu tiền & Check-out
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
