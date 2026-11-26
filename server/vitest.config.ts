import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // All files share one generated SQLite database; run them serially so
    // mutations in one suite cannot race with counts asserted in another.
    fileParallelism: false,
    pool: 'forks',
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
