import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Relative base so the build works on GitHub Pages under /<repo-name>/ without extra config.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
