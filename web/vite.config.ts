import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo el panel llama a /api y Vite lo reenvía a la API agregando la
// clave. Así la clave nunca llega al navegador; en Docker hace lo mismo nginx.
export default defineConfig({
  plugins: [react()],
  // Recharts pesa ~400 kB; para un panel interno no vale la pena partir el bundle.
  build: { chunkSizeWarningLimit: 800 },
  server: {
    proxy: {
      '/api': {
        target: process.env.API_URL ?? 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (ruta) => ruta.replace(/^\/api/, ''),
        headers: { 'x-api-key': process.env.API_KEY ?? '' },
      },
    },
  },
})
