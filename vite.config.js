import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'vendor-motion', test: /node_modules[\\/](motion|framer-motion)[\\/]/, priority: 25 },
            { name: 'vendor-icons', test: /node_modules[\\/]@phosphor-icons[\\/]/, priority: 20 },
            { name: 'vendor-date', test: /node_modules[\\/]date-fns[\\/]/, priority: 15 },
            { name: 'vendor-leaflet', test: /node_modules[\\/]leaflet[\\/]/, priority: 15 },
          ],
        },
      },
    },
  },
})
