import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import pilotageApi from "./server/api.js";

// npm run dev : l'appli et son API locale (/api/...) sur http://localhost:5190.
// Les données vivent dans ./data (JSON versionnés dans le dépôt).
export default defineConfig({
  plugins: [react(), pilotageApi(fileURLToPath(new URL("./data", import.meta.url)))],
  server: { port: 5190, strictPort: true, watch: { ignored: ["**/data/**"] } },
  preview: { port: 5190, strictPort: true },
});
