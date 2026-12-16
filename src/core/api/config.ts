const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim()

if (!configuredUrl) {
  throw new Error(
    "Thiếu VITE_API_BASE_URL. Hãy cấu hình trong file .env (ví dụ http://localhost:4000/api)."
  )
}

const parsedUrl = new URL(configuredUrl)
if (!["http:", "https:"].includes(parsedUrl.protocol)) {
  throw new Error("VITE_API_BASE_URL phải là URL HTTP hoặc HTTPS.")
}

export const API_BASE_URL = configuredUrl.replace(/\/+$/, "")
