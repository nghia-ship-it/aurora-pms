import { CalendarCheck2, ClipboardList } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const reservationsModule: AppModule = {
  id: "reservations",
  title: "Đặt phòng & Lễ tân",
  order: 2,
  icon: CalendarCheck2,
  routes: [
    {
      path: "/pms/reservations",
      title: "Quản lý Đặt phòng & Check-in/out",
      icon: ClipboardList,
      load: () => import("./pages/reservations-page"),
    },
  ],
}

export default reservationsModule
