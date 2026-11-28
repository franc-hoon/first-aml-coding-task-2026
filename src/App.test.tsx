import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './test/renderApp';

describe('App', () => {
  it('shows the Horses & ponies heading', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Horses & ponies' })).toBeVisible();
  });
});
