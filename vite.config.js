import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Muat environment variable dari file .env di root project
  const env = loadEnv(mode, process.cwd(), '')
  const backendTarget = env.VITE_API_BASE_URL || env.VITE_BACKEND_URL || 'http://202.148.25.180:9988'

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    server: {
      host: true, // Izinkan akses dari perangkat lain di LAN (misal: smartphone atau PC lain)
      port: 5173,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false, // Aman jika backend menggunakan SSL self-signed
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.error(`❌ [Vite Proxy Error]: Gagal menghubungkan ke backend (${backendTarget}):`, err.message)
            })
          },
        },
      },
    },
    base: './',
  }
})
