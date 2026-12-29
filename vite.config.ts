import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Browser storage is scoped to the exact origin; never silently select a different port.
  server: {strictPort:true},
  preview: {strictPort:true},
})
