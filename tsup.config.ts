import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts", antd: "src/table/antd/index.ts" },
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true,
  target: "es2022",
  // Shared code goes in a chunk, so `./antd` reuses the core's `Column`
  // (readColumns compares element types by identity).
  splitting: true,
  external: ["react", "react/jsx-runtime", "@tanstack/react-query", "antd"],
});
