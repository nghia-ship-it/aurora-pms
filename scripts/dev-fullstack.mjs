import { spawn } from "node:child_process"

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm"

const children = [
  spawn(pnpmCmd, ["dev:server"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
  spawn(pnpmCmd, ["dev:client"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  }),
]

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exit(0)
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      shutdown()
    }
  })
}
