import { Boxes, Package } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const amenitiesInventoryModule: AppModule = {
  id: "amenities-inventory",
  title: "Kho vật tư",
  order: 5,
  icon: Package,
  routes: [
    {
      path: "/pms/amenities",
      title: "Đồ tiêu hao & Chăn ga (Linen)",
      icon: Boxes,
      load: () => import("./pages/amenities-page"),
    },
  ],
}

export default amenitiesInventoryModule
