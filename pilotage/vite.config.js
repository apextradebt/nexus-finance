import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Un seul fichier JS et un seul CSS : scripts/artifact.mjs les colle dans dist/artifact.html pour l'artifact claude.ai.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5190, strictPort: true },
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: { output: { entryFileNames: "assets/app.js", assetFileNames: "assets/[name][extname]" } },
  },
});
