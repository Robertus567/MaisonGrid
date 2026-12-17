import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { devApi } from "./server/dev-api";

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/zustand") || id.includes("node_modules/scheduler") || id.includes("use-sync-external-store")) return "react";
          if (id.includes("node_modules/three") || id.includes("@react-three")) return "three";
          if (id.includes("node_modules/react") || id.includes("react-router") || id.includes("node_modules/zustand") || id.includes("node_modules/scheduler") || id.includes("use-sync-external-store")) return "react";
        },
      },
    },
  },
});
