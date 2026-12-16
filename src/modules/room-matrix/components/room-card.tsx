import { BedDouble, User, Wrench } from "lucide-react"
import { cn } from "cn"
import { StatusBadge } from "@/core/components/pms-ui"
import {
  ROOM_STATUS_META,
  ROOM_TYPE_LABELS,
  formatCurrency,
} from "@/core/pms/format"
import type { RoomWithContext } from "../hooks/use-room-matrix"

interface RoomCardProps {
  item: RoomWithContext
  onSelect: (roomId: string) => void
}

export function RoomCard({ item, onSelect }: RoomCardProps) {
  const { room, reservation, unsettledTotal } = item
  const meta = ROOM_STATUS_META[room.status]

  return (
    <button
      type="button"
      onClick={() => onSelect(room.id)}
      aria-label={`Phòng ${room.number} - ${meta.label}`}
      className={cn(
        "group flex h-full w-full flex-col justify-between rounded-2xl border p-4 text-left shadow-[0_1px_3px_rgb(15_23_42/0.04)] transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        meta.cardClass
      )}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-lg font-bold tracking-tight text-foreground">
            P.{room.number}
          </span>
          <StatusBadge
            label={meta.label}
            className={meta.badgeClass}
            dotClassName={meta.dotClass}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="rounded-md bg-background/90 px-2 py-0.5 font-medium text-foreground/80 ring-1 ring-border/60">
            {ROOM_TYPE_LABELS[room.type]}
          </span>
          <span className="font-medium text-muted-foreground tabular-nums">
            {formatCurrency(room.baseRate)}/đêm
          </span>
        </div>
      </div>

      <div className="mt-3.5 border-t border-border/60 pt-2.5 text-xs">
        {reservation ? (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <User className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="truncate">{reservation.guestName}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              <span className="truncate">Trả: {reservation.checkOutDate}</span>
              {unsettledTotal > 0 && (
                <span className="shrink-0 font-semibold text-primary tabular-nums">
                  +{formatCurrency(unsettledTotal)}
                </span>
              )}
            </div>
          </div>
        ) : room.status === "out_of_order" ? (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Wrench className="size-3.5 shrink-0" />
            <span className="truncate">{room.note || "Đang khóa bảo trì"}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <BedDouble className="size-3.5 shrink-0" />
            <span className="truncate">
              {room.note || `${room.capacity} khách · ${room.amenities.slice(0, 2).join(", ")}`}
            </span>
          </div>
        )}
      </div>
    </button>
  )
}
