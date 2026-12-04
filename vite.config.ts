import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { glyphFlowMediaPlugin } from "./server/viteMediaPlugin.ts";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), glyphFlowMediaPlugin()],
});
