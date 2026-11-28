import { screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { makeHorse, makeHorses, mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';
import { server } from '../../test/server';

describe('HorsesPage', () => {
  it('paginates 25 horses in pages of 10 without a page-size selector', async () => {
    mockApi(makeHorses(25));
    const app = renderApp();

    await screen.findByText('Horse 1');
    await screen.findByRole('table', { name: 'Horses and ponies' });
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(11);
    expect(screen.getByText('1–10 of 25')).toBeVisible();
    expect(screen.queryByLabelText('Rows per page')).not.toBeInTheDocument();

    await app.user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(screen.getByText('11–20 of 25')).toBeVisible();
    await app.user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(screen.getByText('21–25 of 25')).toBeVisible();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(6);
  });

  it('shows blanks, preserves zero, and formats numbers', async () => {
    mockApi([
      makeHorse({ profile: undefined, name: 'Blank horse' }),
      makeHorse({
        name: 'Partial',
        profile: { favouriteFood: ' ', physical: { height: 198.99, weight: 0 } },
      }),
    ]);
    renderApp();

    await screen.findByText('Blank horse');
    const table = screen.getByRole('table', { name: 'Horses and ponies' });
    const rows = within(table).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Blank horse');
    const blankCells = within(rows[1]).getAllByRole('cell').slice(1);
    expect(blankCells.every((cell) => cell.textContent === '-')).toBe(true);
    expect(screen.getByText('198.99')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();

    expect(screen.queryByText(makeHorses(1)[0].id)).not.toBeInTheDocument();
  });

  it('loads after a delay and shows 10 skeleton rows', async () => {
    server.use(
      http.get('http://localhost:3016/horse', async () => {
        await delay(50);
        return HttpResponse.json(makeHorses(3).map((horse) => ({ ...horse, profile: null })));
      }),
    );
    renderApp();

    expect(await screen.findAllByTestId('horse-skeleton-row')).toHaveLength(10);
    expect(await screen.findByText('Horse 1')).toBeVisible();
  });

  it('shows a first-load error and recovers on Retry', async () => {
    let shouldFail = true;
    server.use(
      http.get('http://localhost:3016/horse', () => {
        if (shouldFail) return HttpResponse.json({ error: 'failed' }, { status: 500 });
        return HttpResponse.json(makeHorses(2));
      }),
    );
    const app = renderApp();

    expect(await screen.findByText("Couldn't load horses. Is the API running?")).toBeVisible();
    shouldFail = false;
    await app.user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Horse 1')).toBeVisible();
  });

  it('skips records without an id and reports incomplete payloads', async () => {
    server.use(
      http.get('http://localhost:3016/horse', () =>
        HttpResponse.json([
          makeHorse({ name: 'Usable' }),
          { name: 'Missing id', profile: null },
        ]),
      ),
    );
    renderApp();

    expect(await screen.findByText('Usable')).toBeVisible();
    expect(screen.getByText("1 record couldn't be displayed.")).toBeVisible();
  });

  it('shows an empty state for an empty array', async () => {
    mockApi([]);
    renderApp();
    expect(await screen.findByText('No horses yet.')).toBeVisible();
  });

  it('shows the error state for a non-array payload', async () => {
    server.use(
      http.get('http://localhost:3016/horse', () =>
        HttpResponse.json({ horses: makeHorses(2) }),
      ),
    );
    renderApp();
    expect(await screen.findByText("Couldn't load horses. Is the API running?")).toBeVisible();
  });

  it('keeps rows and shows a notice when refetch fails', async () => {
    mockApi(makeHorses(2));
    const app = renderApp();
    await screen.findByText('Horse 1');

    server.use(
      http.get('http://localhost:3016/horse', () =>
        HttpResponse.json({ error: 'failed' }, { status: 500 }),
      ),
    );
    await app.queryClient.invalidateQueries({ queryKey: ['horses'] });

    await waitFor(() => expect(screen.getByText("Couldn't refresh")).toBeVisible());
    expect(screen.getByText('Horse 1')).toBeVisible();
  });
});
