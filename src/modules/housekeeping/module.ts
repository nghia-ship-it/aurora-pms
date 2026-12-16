import { Archive, Sparkles, SprayCan } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const housekeepingModule: AppModule = {
  id: "housekeeping",
  title: "Buồng phòng",
  order: 3,
  icon: Sparkles,
  routes: [
    {
      path: "/pms/housekeeping",
      title: "Điều phối dọn phòng",
      icon: SprayCan,
      load: () => import("./pages/housekeeping-page"),
    },
    {
      path: "/pms/housekeeping/lost-found",
      title: "Đồ thất lạc (Lost & Found)",
      icon: Archive,
      load: () => import("./pages/lost-found-page"),
    },
  ],
}

export default housekeepingModule
