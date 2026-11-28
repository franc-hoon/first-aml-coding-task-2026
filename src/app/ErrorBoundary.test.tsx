import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { allowExpectedConsole } from '../test/setup';
import { ErrorBoundary } from './ErrorBoundary';

function ThrowingChild(): never {
  throw new Error('test render failure');
}

describe('ErrorBoundary', () => {
  it('renders a reload fallback when a child throws', () => {
    allowExpectedConsole('error', 20);

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeVisible();
  });
});
