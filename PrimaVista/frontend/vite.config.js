import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// Backend runs natively on the host; from inside Docker it is host.docker.internal
const target = process.env.API_TARGET || "http://localhost:8080"
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": target } },
})
