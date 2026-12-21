import { defineConfig } from "vitest/config";

// Tes memakai PostgreSQL sungguhan di database terpisah (berakhiran _test).
const url = process.env.TEST_DATABASE_URL || "postgresql://parang:parang@localhost:5434/operasional_test?schema=public";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    globalSetup: "./test/globalSetup.ts",
    fileParallelism: false,
    env: { DATABASE_URL: url, DIRECT_URL: url },
  },
});
