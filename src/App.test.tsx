import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './test/renderApp';
import { mockApi } from './test/mockApi';

describe('App', () => {
  it('shows the Horses & ponies heading', () => {
    mockApi([]);
    renderApp();

    expect(screen.getByRole('heading', { name: 'Horses & ponies' })).toBeVisible();
  });
});
