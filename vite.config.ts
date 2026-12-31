import { defineConfig } from "vitest/config"
import { execSync } from "node:child_process"
import { fileURLToPath, URL } from "node:url"

/** Two players need the same rules, so each build has a name. */
const build = execSync("git rev-parse --short HEAD").toString().trim()

export default defineConfig({
  define: { __BUILD__: JSON.stringify(build) },
  base: "./",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    globals: true,
  },
})
