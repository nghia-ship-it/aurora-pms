import { Coffee, ReceiptText } from "lucide-react"
import type { AppModule } from "@/core/types/module"

const folioServicesModule: AppModule = {
  id: "folio-services",
  title: "Dịch vụ & Hóa đơn",
  order: 4,
  icon: ReceiptText,
  routes: [
    {
      path: "/pms/folio-services",
      title: "Ghi nợ dịch vụ (Charge to Room)",
      icon: Coffee,
      load: () => import("./pages/folio-services-page"),
    },
  ],
}

export default folioServicesModule
