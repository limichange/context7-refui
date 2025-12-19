import { defineConfig } from 'vite'
import { refurbish } from 'refurbish/vite'

export default defineConfig({
  plugins: [refurbish()],
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'refui'
  }
})
