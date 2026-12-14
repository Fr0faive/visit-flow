import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.spec.ts", "test/**/*.e2e-spec.ts"],
  },
  // SWC dibutuhkan agar decorator + emitDecoratorMetadata NestJS berjalan di Vitest
  plugins: [swc.vite({ module: { type: "es6" } })],
});
