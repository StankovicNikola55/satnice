import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path' // ← dodaj ovo

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src') // ← ovo dodaj
    }
  },
  build: {
    rollupOptions: {
      external: ['electron']
    }
  }
})
