import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O back-end libera CORS para http://localhost:5173 (CORS_ORIGENS), então o front roda nessa porta.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
})
