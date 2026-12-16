import cors from "cors"
import express from "express"
import mongoose from "mongoose"
import { connectDatabase } from "./config/db.js"
import { env } from "./config/env.js"
import { pmsErrorHandler, pmsRouter } from "./routes/pms.routes.js"
import { ensureSeeded } from "./seed/seed-data.js"

const app = express()

app.use(
  cors({
    origin: true,
    credentials: true,
  })
)
app.use(express.json())

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  })
})

app.use("/api", pmsRouter)
app.use(pmsErrorHandler)

async function bootstrap() {
  await connectDatabase()
  await ensureSeeded()
  app.listen(env.PORT, () => {
    console.log(
      `[Server] Aurora PMS MongoDB API running at http://localhost:${env.PORT}/api`
    )
  })
}

void bootstrap().catch((cause: unknown) => {
  console.error("[Server] Failed to start:", cause)
  process.exit(1)
})
