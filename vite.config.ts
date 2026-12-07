import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relatieve base: werkt op GitHub Pages onder /s4w2-proto/ en lokaal.
export default defineConfig({
  base: './',
  plugins: [react()],
})
