import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    host: true, // accesible desde otros equipos de la red
    // El frontend usa rutas relativas (/api, /uploads); el proxy
    // las reenvía al backend (Express, puerto 4001).
    proxy: {
      "/api": {
        target: "http://localhost:4001",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:4001",
        changeOrigin: true,
      },
    },
  },
});
