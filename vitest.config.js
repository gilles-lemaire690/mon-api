import { defineConfig } from 'vitest/config';

const testSuites = [
  'tests/unit/**/*.test.js',
  'tests/integration/**/*.test.js',
  'tests/system/**/*.test.js',
];

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: testSuites,
    setupFiles: ['tests/setup.js'],
    testTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov', 'html'],
      reportsDirectory: 'coverage',
      all: true,
      include: ['src/**/*.js'],
      exclude: ['src/**/*.test.js', 'src/swagger.js'],
      thresholds: {
        lines: 70,
        functions: 65,
        branches: 60,
        statements: 70,
      },
    },
  },
});
