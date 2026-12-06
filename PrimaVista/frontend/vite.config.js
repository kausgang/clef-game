import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

// Backend runs natively on the host; from inside Docker it is host.docker.internal
const target = process.env.API_TARGET || "http://localhost:8080";

export default defineConfig(({ mode }) => {
  // `npm run dev:lan` (vite --mode lan) or HTTPS=1 serves a self-signed certificate. Browsers only
  // allow Web MIDI on https:// or localhost, so this is needed when opening the app from another computer.
  const https = mode === "lan" || !!process.env.HTTPS;
  return {
    plugins: [react(), ...(https ? [basicSsl()] : [])],
    server: { port: 5173, allowedHosts: true, proxy: { "/api": target } },
  };
});
