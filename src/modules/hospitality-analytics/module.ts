import { BarChart3, TrendingUp } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const hospitalityAnalyticsModule: AppModule = {
  id: "hospitality-analytics",
  title: "Báo cáo & Chỉ số",
  order: 6,
  icon: BarChart3,
  routes: [
    {
      path: "/pms/analytics",
      title: "Hiệu suất kinh doanh (RevPAR & ADR)",
      icon: TrendingUp,
      load: () => import("./pages/analytics-page"),
    },
  ],
}

export default hospitalityAnalyticsModule
