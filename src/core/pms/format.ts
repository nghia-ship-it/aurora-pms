import type {
  AmenityCategory,
  BookingSource,
  HousekeepingPriority,
  HousekeepingTaskStatus,
  HousekeepingTaskType,
  LostAndFoundStatus,
  ReservationStatus,
  RoomStatus,
  RoomType,
  ServiceCategory,
} from "./types"

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
})

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(Math.round(amount))
}

export function formatDate(isoOrDate: string): string {
  if (!isoOrDate) return "—"
  const parsed = new Date(isoOrDate)
  if (Number.isNaN(parsed.getTime())) return isoOrDate
  return parsed.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export function formatDateTime(iso: string): string {
  if (!iso) return "—"
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** Calculates stay nights (minimum 1 night for day-use or same-day checkout). */
export function calculateNights(checkInDate: string, checkOutDate: string): number {
  const start = new Date(checkInDate)
  const end = new Date(checkOutDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1
  const diffDays = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  )
  return Math.max(1, diffDays)
}

export function todayInputDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function addDaysInputDate(baseDate: string, days: number): string {
  const parsed = new Date(baseDate)
  if (Number.isNaN(parsed.getTime())) return todayInputDate()
  parsed.setDate(parsed.getDate() + days)
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, "0")
  const day = String(parsed.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export interface StatusMeta {
  label: string
  badgeClass: string
  cardClass: string
  dotClass: string
}

export const ROOM_STATUS_META: Record<RoomStatus, StatusMeta> = {
  available: {
    label: "Trống sẵn sàng",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    cardClass:
      "border-emerald-500/35 bg-emerald-50/70 hover:border-emerald-500 dark:bg-emerald-950/25",
    dotClass: "bg-emerald-500",
  },
  occupied: {
    label: "Đang có khách",
    badgeClass:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    cardClass:
      "border-rose-500/35 bg-rose-50/70 hover:border-rose-500 dark:bg-rose-950/25",
    dotClass: "bg-rose-500",
  },
  dirty: {
    label: "Chờ dọn phòng",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300",
    cardClass:
      "border-amber-500/40 bg-amber-50/80 hover:border-amber-500 dark:bg-amber-950/25",
    dotClass: "bg-amber-500",
  },
  cleaning: {
    label: "Đang dọn dẹp",
    badgeClass:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    cardClass:
      "border-sky-500/35 bg-sky-50/70 hover:border-sky-500 dark:bg-sky-950/25",
    dotClass: "bg-sky-500",
  },
  out_of_order: {
    label: "Đang bảo trì",
    badgeClass:
      "border-zinc-500/30 bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
    cardClass:
      "border-zinc-400/50 bg-zinc-100/90 hover:border-zinc-500 dark:bg-zinc-900/60",
    dotClass: "bg-zinc-500",
  },
}

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  standard: "Standard",
  superior: "Superior",
  deluxe: "Deluxe",
  suite: "Executive Suite",
}

export const RESERVATION_STATUS_META: Record<
  ReservationStatus,
  { label: string; badgeClass: string }
> = {
  confirmed: {
    label: "Đã xác nhận",
    badgeClass:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  checked_in: {
    label: "Đang lưu trú",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  checked_out: {
    label: "Đã trả phòng",
    badgeClass:
      "border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
  },
  cancelled: {
    label: "Đã hủy",
    badgeClass:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
}

export const BOOKING_SOURCE_LABELS: Record<BookingSource, string> = {
  direct: "Đặt trực tiếp",
  walk_in: "Khách vãng lai",
  booking: "OTA / Booking",
  corporate: "Khách doanh nghiệp",
}

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  minibar: "Minibar",
  laundry: "Giặt ủi",
  spa: "Spa & Wellness",
  restaurant: "Nhà hàng & F&B",
  transport: "Đưa đón sân bay",
}

export const HOUSEKEEPING_TYPE_LABELS: Record<HousekeepingTaskType, string> = {
  checkout_clean: "Dọn trả phòng",
  stayover_clean: "Dọn phòng khách ở",
  deep_clean: "Tổng vệ sinh",
  maintenance_check: "Kiểm tra kỹ thuật",
}

export const HOUSEKEEPING_PRIORITY_META: Record<
  HousekeepingPriority,
  { label: string; badgeClass: string }
> = {
  urgent: {
    label: "Khẩn cấp",
    badgeClass:
      "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  high: {
    label: "Ưu tiên cao",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  normal: {
    label: "Bình thường",
    badgeClass:
      "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
}

export const HOUSEKEEPING_STATUS_META: Record<
  HousekeepingTaskStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Chờ xử lý",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  in_progress: {
    label: "Đang thực hiện",
    badgeClass:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  completed: {
    label: "Đã dọn xong",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  inspected: {
    label: "Đã nghiệm thu",
    badgeClass:
      "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
}

export const LOST_FOUND_STATUS_META: Record<
  LostAndFoundStatus,
  { label: string; badgeClass: string }
> = {
  stored: {
    label: "Đang lưu kho",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  },
  returned: {
    label: "Đã trả khách",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  disposed: {
    label: "Đã xử lý / Thanh lý",
    badgeClass:
      "border-zinc-500/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
  },
}

export const AMENITY_CATEGORY_LABELS: Record<AmenityCategory, string> = {
  linen: "Chăn ga & Khăn (Linen)",
  toiletries: "Đồ dùng phòng tắm",
  beverage: "Đồ uống & Trà/Cà phê",
  paper: "Giấy & Vật tư tiêu hao",
}
