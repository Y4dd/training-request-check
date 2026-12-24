import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative, so the same build works at the root of a site or under /training-request-check/.
  base: './',
  // Browsers keep saved work per address, so a silent change of port would look like lost work.
  server: { port: 5310, strictPort: true },
  preview: { port: 5319, strictPort: true },
  plugins: [react()],
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
