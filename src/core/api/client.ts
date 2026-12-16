import { API_BASE_URL } from "./config"

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = "ApiError"
  }
}

/** Shared transport for standalone MongoDB Express API. */
export async function request(
  path: string,
  options: RequestInit = {}
): Promise<unknown> {
  const timeout = AbortSignal.timeout(15000)
  const headers = new Headers(options.headers)
  headers.set("Accept", "application/json")
  if (options.body) headers.set("Content-Type", "application/json")

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    signal: options.signal
      ? AbortSignal.any([options.signal, timeout])
      : timeout,
  })

  if (!response.ok) {
    let message = `Yêu cầu thất bại (HTTP ${response.status}).`
    try {
      const payload = (await response.json()) as { message?: string }
      if (typeof payload?.message === "string" && payload.message.trim()) {
        message = payload.message
      }
    } catch {
      // Fall back to generic HTTP status message when error body is not JSON.
    }
    throw new ApiError(response.status, message)
  }

  return response.status === 204 ? undefined : response.json()
}
