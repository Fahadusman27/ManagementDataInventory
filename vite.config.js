import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'


export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://172.16.1.11:8080', // ganti 8080 sesuai port backend Go kamu
        // target: 'http://localhost:8080', // ganti 8080 sesuai port backend Go kamu
        changeOrigin: true,
      },
    },
  },
  base: './',
})

// export default defineConfig({
//   plugins: [react(),
//   tailwindcss(),
//   ],
//   base: './', // Tambahkan baris ini
// })