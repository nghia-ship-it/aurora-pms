# Aurora PMS — Hệ thống Quản trị Vận hành Khách sạn (Full-stack MongoDB)

Phiên bản độc lập hoàn toàn (React 19 + TypeScript + Express + Mongoose/MongoDB), tổ chức theo kiến trúc Modular.

## Yêu cầu môi trường
- Node.js >= 20, pnpm
- MongoDB Server đang chạy tại `mongodb://127.0.0.1:27017` (database mặc định: `pms_hotel_db`)

## Cấu hình & Khởi chạy

1. Cài đặt toàn bộ dependencies (Frontend + Backend):
   ```sh
   pnpm install
   ```
2. Kiểm tra file cấu hình:
   - Root `.env`: `VITE_API_BASE_URL=http://localhost:4000/api`
   - `server/.env`: `PORT=4000`, `MONGODB_URI=mongodb://127.0.0.1:27017/pms_hotel_db`
3. Chạy đồng thời Backend MongoDB API + Frontend:
   ```sh
   pnpm dev
   ```
   - Backend API: `http://localhost:4000/api` (tự động seed dữ liệu mẫu vào 8 collections MongoDB khi DB trống)
   - Frontend App: `http://localhost:6062`

## Kiểm tra chất lượng
```sh
pnpm check:modules
pnpm lint
pnpm typecheck
pnpm build
pnpm test:e2e
```
