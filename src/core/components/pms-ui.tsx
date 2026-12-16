import type { ComponentProps, ReactNode } from "react"
import { cn } from "cn"
import { RefreshCw } from "lucide-react"
import { Button } from "@/core/components/ui/button"

interface StatusBadgeProps {
  label: string
  className?: string
  dotClassName?: string
}

export function StatusBadge({
  label,
  className = "",
  dotClassName,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        className
      )}
    >
      {dotClassName && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", dotClassName)}
        />
      )}
      {label}
    </span>
  )
}

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: ReactNode
  accentClassName?: string
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accentClassName = "bg-primary/10 text-primary",
}: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_2px_8px_rgb(15_23_42/0.04)] transition-shadow hover:shadow-[0_4px_16px_rgb(15_23_42/0.07)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
        <span className={cn("shrink-0 rounded-xl p-2.5", accentClassName)}>
          {icon}
        </span>
      </div>
    </div>
  )
}

export function Select({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 dark:bg-input/30",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

interface PmsConnectionBannerProps {
  loading: boolean
  error: string | null
  initialized: boolean
  onRetry: () => void
}

export function PmsConnectionBanner({
  loading,
  error,
  initialized,
  onRetry,
}: PmsConnectionBannerProps) {
  if (error) {
    return (
      <div
        role="alert"
        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        <span>
          <strong>Lỗi kết nối MongoDB API:</strong> {error}
        </span>
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw />
          Thử kết nối lại
        </Button>
      </div>
    )
  }

  if (loading && !initialized) {
    return (
      <div
        role="status"
        className="mb-5 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground"
      >
        Đang đồng bộ dữ liệu từ máy chủ MongoDB…
      </div>
    )
  }

  return null
}
