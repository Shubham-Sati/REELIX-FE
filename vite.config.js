import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import reelixApi from "./server/reelixApi.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// Where the REELIX repo lives. Default: the folder next to this one. Override: REELIX_ROOT=/path npm run dev
const reelixRoot = process.env.REELIX_ROOT || path.resolve(here, "../REELIX");

export default defineConfig({
  plugins: [react(), reelixApi({ root: reelixRoot })],
  resolve: { alias: { "@": path.resolve(here, "src") } },
  server: { port: 5183, strictPort: false },
  preview: { port: 5183 },
});
