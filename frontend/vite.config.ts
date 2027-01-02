import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  plugins: [tailwind()],
  server: { proxy: { "/api": "http://127.0.0.1:8080" } },
});
