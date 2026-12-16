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
        "flex w-full flex-col justify-between rounded-xl border p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        meta.cardClass
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight">
              P.{room.number}
            </span>
            <span className="rounded bg-background/80 px-1.5 py-0.5 text-[1.1rem] font-medium text-muted-foreground">
              {ROOM_TYPE_LABELS[room.type]}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatCurrency(room.baseRate)} / đêm · {room.capacity} khách
          </p>
        </div>
        <StatusBadge
          label={meta.label}
          className={meta.badgeClass}
          dotClassName={meta.dotClass}
        />
      </div>

      <div className="mt-3 border-t border-border/60 pt-2.5 text-xs">
        {reservation ? (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <User className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="truncate">{reservation.guestName}</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Trả: {reservation.checkOutDate}</span>
              {unsettledTotal > 0 && (
                <span className="font-medium text-primary">
                  +{formatCurrency(unsettledTotal)} DV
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
              {room.note || room.amenities.slice(0, 2).join(" · ")}
            </span>
          </div>
        )}
      </div>
    </button>
  )
}
