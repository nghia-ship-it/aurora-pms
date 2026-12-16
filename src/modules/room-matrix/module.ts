import { Grid2x2, LayoutGrid } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const roomMatrixModule: AppModule = {
  id: "room-matrix",
  title: "Sơ đồ phòng",
  order: 1,
  icon: Grid2x2,
  routes: [
    {
      path: "/pms/room-matrix",
      title: "Ma trận phòng trực quan",
      icon: LayoutGrid,
      load: () => import("./pages/room-matrix-page"),
    },
  ],
}

export default roomMatrixModule
