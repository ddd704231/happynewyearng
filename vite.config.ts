import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // relative paths, so the site also works in a subfolder such as GitHub Pages
  base: './',
  plugins: [react()],
})
