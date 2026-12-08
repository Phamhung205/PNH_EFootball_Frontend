import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dấu phiên bản (hiện ở cuối trang): mã commit Vercel + giờ build (UTC).
// Dùng để biết điện thoại đang chạy bản nào.
const sha = (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) || 'local'
const when = new Date().toISOString().slice(0, 16).replace('T', ' ')

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(`${sha} · ${when} UTC`),
  },
})