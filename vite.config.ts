import { defineConfig } from "vite";
import { resolve } from "node:path";

const page = (f: string) => resolve(import.meta.dirname, "web", f);
export default defineConfig({
  root: "web",
  publicDir: "../public",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: { input: [page("index.html"), page("gv.html"), page("chieu.html")] },
  },
  server: { proxy: { "/api": { target: "http://localhost:8787", ws: true } } },
});
