import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // As regras precisam do emulador do Firestore: npm run test:rules
    exclude: process.env.FIRESTORE_EMULATOR_HOST ? [] : ["tests/rules/**"],
    testTimeout: 60_000,
  },
});
