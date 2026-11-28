import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { server } from './server';

const allowedConsoleCalls = { error: 0, warn: 0 };

export function allowExpectedConsole(
  method: 'error' | 'warn',
  count = 1,
) {
  allowedConsoleCalls[method] += count;
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  allowedConsoleCalls.error = 0;
  allowedConsoleCalls.warn = 0;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  const errorSpy = vi.mocked(console.error);
  const warnSpy = vi.mocked(console.warn);
  const unexpectedErrors = Math.max(
    0,
    errorSpy.mock.calls.length - allowedConsoleCalls.error,
  );
  const unexpectedWarnings = Math.max(
    0,
    warnSpy.mock.calls.length - allowedConsoleCalls.warn,
  );
  vi.restoreAllMocks();
  if (unexpectedErrors > 0 || unexpectedWarnings > 0) {
    throw new Error(
      `Unexpected console output: ${unexpectedErrors} error(s), ${unexpectedWarnings} warning(s).`,
    );
  }
});

afterAll(() => {
  server.close();
});
