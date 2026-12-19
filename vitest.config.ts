import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
export default defineConfig({
  plugins: [
    {
      name: "skill-as-text",
      enforce: "pre",
      load(id) {
        if (id.endsWith("SKILL.md") || id.endsWith(".txt"))
          return `export default ${JSON.stringify(readFileSync(id, "utf8"))}`;
      },
    },
  ],
});
