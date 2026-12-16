import "dotenv/config"
import { z } from "zod"

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z
    .string()
    .min(1, "Thiếu biến môi trường MONGODB_URI")
    .default("mongodb://127.0.0.1:27017/pms_hotel_db"),
  CLIENT_ORIGIN: z.string().default("http://localhost:6062"),
})

export const env = envSchema.parse(process.env)
