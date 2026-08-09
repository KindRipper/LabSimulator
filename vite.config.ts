import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/LabSimulator/',
  plugins: [vue()],
  server: {
    port: 5173,
    open: false
  }
})
