import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '$amplify/env/createQrCodeFunction': path.resolve(
        __dirname,
        'tests/__mocks__/amplify-env.ts'
      ),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
