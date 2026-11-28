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
    const blankCells = within(rows[1]).getAllByRole('cell').slice(1, -1);
    expect(blankCells.every((cell) => cell.textContent === '-')).toBe(true);
    expect(screen.getByText('198.99')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();

    expect(screen.queryByText(makeHorses(1)[0].id)).not.toBeInTheDocument();
  });

  it('shows horse, pony, and unknown type labels', async () => {
    mockApi([
      makeHorse({
        name: 'Tall horse',
        profile: { physical: { height: 200, weight: 450 } },
      }),
      makeHorse({
        name: 'Short horse',
        profile: { physical: { height: 120, weight: 450 } },
      }),
      makeHorse({ name: 'Unknown type', profile: undefined }),
    ]);
    renderApp();

    await screen.findByText('Tall horse');
    const table = screen.getByRole('table', { name: 'Horses and ponies' });
    expect(within(table).getByRole('columnheader', { name: 'Type' })).toBeVisible();

    const rows = within(table).getAllByRole('row');
    expect(within(rows[1]).getByText('Horse').closest('.MuiChip-root')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Pony').closest('.MuiChip-root')).toBeInTheDocument();
    expect(within(rows[3]).getAllByRole('cell')[4]).toHaveTextContent('-');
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
        HttpResponse.json([makeHorse({ name: 'Usable' }), { name: 'Missing id', profile: null }]),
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
      http.get('http://localhost:3016/horse', () => HttpResponse.json({ horses: makeHorses(2) })),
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

  it('opens by row or Edit button and saves a complete replacement', async () => {
    const horse = makeHorse({
      name: 'Poppy',
      profile: {
        favouriteFood: 'Oats',
        physical: { height: 198.99, weight: 450 },
        extraProfile: true,
      },
      extraHorse: 'keep-me',
    });
    const api = mockApi([horse]);
    const app = renderApp();
    await screen.findByText('Poppy');

    await app.user.click(screen.getByText('Poppy'));
    expect(await screen.findByRole('dialog', { name: 'Edit horse' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Poppy');

    await app.user.click(screen.getByRole('button', { name: 'Cancel' }));
    await app.user.click(screen.getByRole('button', { name: 'Edit Poppy' }));

    const weight = screen.getByRole('spinbutton', { name: 'Weight (kg)' });
    await app.user.clear(weight);
    await app.user.type(weight, '475');
    await app.user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(
        api.calls.some((call) => call.method === 'PUT' && call.path === `/horse/${horse.id}`),
      ).toBe(true),
    );
    const put = api.calls.find(
      (call) => call.method === 'PUT' && call.path === `/horse/${horse.id}`,
    );
    expect(put?.body).not.toHaveProperty('id');
    expect(put?.body).not.toHaveProperty('type');
    expect(put?.body).not.toHaveProperty('classification');
    expect(JSON.stringify(put?.body)).not.toContain('EquineType');
    expect(put?.body).toMatchObject({
      name: 'Poppy',
      extraHorse: 'keep-me',
      profile: {
        favouriteFood: 'Oats',
        extraProfile: true,
        physical: { height: 198.99, weight: 475 },
      },
    });
    expect(await screen.findByText('Saved Poppy')).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Edit horse' })).not.toBeInTheDocument();
  });

  it('keeps values and allows retry after a 500', async () => {
    const horse = makeHorse({ name: 'Poppy' });
    mockApi([horse]);
    const app = renderApp();
    await screen.findByText('Poppy');
    await app.user.click(screen.getByRole('button', { name: 'Edit Poppy' }));

    const weight = screen.getByRole('spinbutton', { name: 'Weight (kg)' });
    await app.user.clear(weight);
    await app.user.type(weight, '460');

    server.use(
      http.put(`http://localhost:3016/horse/${horse.id}`, () =>
        HttpResponse.json({ error: 'failed' }, { status: 500 }),
      ),
    );
    await app.user.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText("Something went wrong. Your changes weren't saved."),
    ).toBeVisible();
    expect(weight).toHaveValue(460);
    expect(screen.getByRole('dialog', { name: 'Edit horse' })).toBeVisible();

    const recoveredApi = mockApi([horse]);
    await app.user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Edit horse' })).not.toBeInTheDocument(),
    );
    expect(
      recoveredApi.calls.some(
        (call) => call.method === 'PUT' && call.path === `/horse/${horse.id}`,
      ),
    ).toBe(true);
  });

  it('adds a complete horse without an id and jumps to the last page', async () => {
    const api = mockApi(makeHorses(10));
    const app = renderApp();
    await screen.findByText('Horse 1');

    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));
    expect(await screen.findByRole('dialog', { name: 'Add horse' })).toBeVisible();
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'New horse');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add horse' })).not.toBeInTheDocument(),
    );
    expect(
      api.calls.filter((call) => call.method === 'PUT' && call.path === '/horse'),
    ).toHaveLength(1);
    const put = api.calls.find((call) => call.method === 'PUT' && call.path === '/horse');
    expect(put?.body).toMatchObject({
      name: 'New horse',
      profile: { physical: { height: 160, weight: 450 } },
    });
    expect(put?.body).not.toHaveProperty('id');
    expect(put?.body).not.toHaveProperty('type');
    expect(put?.body).not.toHaveProperty('classification');
    expect(await screen.findByText('Added New horse')).toBeVisible();
    expect(screen.getByText('11–11 of 11')).toBeVisible();
    expect(screen.getByText('New horse')).toBeVisible();
    expect(
      api.calls.filter((call) => call.method === 'GET' && call.path === '/horse'),
    ).toHaveLength(1);
  });

  it('creates exactly once for a rapid double submit', async () => {
    const api = mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');
    await app.user.click(screen.getAllByRole('button', { name: 'Add horse' })[0]);
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Double horse');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');

    await app.user.dblClick(screen.getByRole('button', { name: 'Add horse' }));

    await waitFor(() =>
      expect(
        api.calls.filter((call) => call.method === 'PUT' && call.path === '/horse').length,
      ).toBe(1),
    );
  });

  it('shows the server name validation message', async () => {
    mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');
    await app.user.click(screen.getAllByRole('button', { name: 'Add horse' })[0]);
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Rejected');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');

    server.use(
      http.put('http://localhost:3016/horse', () =>
        HttpResponse.text('Must provide a name', {
          status: 400,
          headers: { 'Content-Type': 'text/plain' },
        }),
      ),
    );
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    expect(await screen.findByText('Must provide a name')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Rejected');
  });

  it('shows an ambiguous-outcome message and refetches the list', async () => {
    const api = mockApi([makeHorse({ name: 'Existing' })]);
    const app = renderApp();
    await screen.findByText('Existing');
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Unknown');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');

    server.use(http.put('http://localhost:3016/horse', () => HttpResponse.error()));
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    expect(
      await screen.findByText(
        "We couldn't confirm this was saved. Check the list before trying again.",
      ),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        api.calls.filter((call) => call.method === 'GET' && call.path === '/horse').length,
      ).toBeGreaterThan(1),
    );
  });

  it('sends full form values, appends the horse and exposes new food options', async () => {
    const api = mockApi([makeHorse({ name: 'Poppy' })]);
    const app = renderApp();
    await screen.findByText('Poppy');

    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Juniper');
    await app.user.type(
      screen.getByRole('combobox', { name: 'Favourite food (optional)' }),
      'Fish & Chips',
    );
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '152.5');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '467.25');
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add horse' })).not.toBeInTheDocument(),
    );
    const put = api.calls.find((call) => call.method === 'PUT' && call.path === '/horse');
    expect(put?.body).toMatchObject({
      name: 'Juniper',
      profile: {
        favouriteFood: 'Fish & Chips',
        physical: { height: 152.5, weight: 467.25 },
      },
    });
    expect(await screen.findByText('Juniper')).toBeVisible();

    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));
    await app.user.click(
      await screen.findByRole('combobox', { name: 'Favourite food (optional)' }),
    );
    expect(await screen.findByRole('option', { name: 'Fish & Chips' })).toBeVisible();
  });

  it('blocks blank names without sending a request', async () => {
    const api = mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');

    await app.user.click(screen.getAllByRole('button', { name: 'Add horse' })[0]);
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), '   ');
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    expect(screen.getByText('Enter a name')).toBeVisible();
    expect(api.calls.filter((call) => call.method === 'PUT')).toHaveLength(0);
  });

  it('opens the add dialog from the empty-state call to action', async () => {
    mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');

    const addButtons = screen.getAllByRole('button', { name: 'Add horse' });
    await app.user.click(addButtons[1]);

    expect(await screen.findByRole('dialog', { name: 'Add horse' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('');
  });

  it('keeps the add dialog open after a 500 and allows a successful retry', async () => {
    let fail = true;
    mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');
    await app.user.click(screen.getAllByRole('button', { name: 'Add horse' })[0]);
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Retry horse');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');

    server.use(
      http.put('http://localhost:3016/horse', () => {
        if (fail) return HttpResponse.json({ error: 'failed' }, { status: 500 });
        return HttpResponse.json('00000000-0000-4000-8000-000000000099');
      }),
    );
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    expect(
      await screen.findByText("Something went wrong. Your changes weren't saved."),
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Retry horse');

    fail = false;
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add horse' })).not.toBeInTheDocument(),
    );
  });

  it('blocks Escape and backdrop dismissal while an add is pending', async () => {
    mockApi([]);
    const app = renderApp();
    await screen.findByText('No horses yet.');
    await app.user.click(screen.getAllByRole('button', { name: 'Add horse' })[0]);
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Slow horse');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Height (cm)' }), '160');
    await app.user.type(screen.getByRole('spinbutton', { name: 'Weight (kg)' }), '450');

    server.use(
      http.put('http://localhost:3016/horse', async () => {
        await delay(100);
        return HttpResponse.json('00000000-0000-4000-8000-000000000100');
      }),
    );
    await app.user.click(screen.getByRole('button', { name: 'Add horse' }));

    await app.user.keyboard('{Escape}');
    await app.user.click(document.body);
    expect(screen.getByRole('dialog', { name: 'Add horse' })).toBeVisible();
  });

  it('shows a timeout error for a slow list and Retry recovers', async () => {
    let slow = true;
    server.use(
      http.get('http://localhost:3016/horse', async () => {
        if (slow) await delay(100);
        return HttpResponse.json(makeHorses(2));
      }),
    );
    const app = renderApp(10);

    expect(await screen.findByText("Couldn't load horses. Is the API running?")).toBeVisible();
    slow = false;
    await app.user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Horse 1')).toBeVisible();
  });

  it('closes an edit and refetches when the server returns 404', async () => {
    const horse = makeHorse({ name: 'Poppy' });
    const api = mockApi([horse]);
    const app = renderApp();
    await screen.findByText('Poppy');
    await app.user.click(screen.getByRole('button', { name: 'Edit Poppy' }));
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), '!');

    server.use(
      http.put(`http://localhost:3016/horse/${horse.id}`, () =>
        HttpResponse.json({ title: 'Not found' }, { status: 404 }),
      ),
    );
    await app.user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This horse no longer exists.');
    expect(screen.queryByRole('dialog', { name: 'Edit horse' })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        api.calls.filter((call) => call.method === 'GET' && call.path === '/horse').length,
      ).toBeGreaterThan(1),
    );
  });

  it('does not leak form values between horses', async () => {
    const horseA = makeHorse({ name: 'Horse A', profile: { favouriteFood: 'Apples' } });
    const horseB = makeHorse({ name: 'Horse B', profile: { favouriteFood: 'Oats' } });
    mockApi([horseA, horseB]);
    const app = renderApp();
    await screen.findByText('Horse A');

    await app.user.click(screen.getByRole('button', { name: 'Edit Horse A' }));
    await app.user.clear(screen.getByRole('textbox', { name: 'Name' }));
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Unsaved A');
    await app.user.click(screen.getByRole('button', { name: 'Cancel' }));

    await app.user.click(screen.getByRole('button', { name: 'Edit Horse B' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Horse B');
    expect(screen.getByRole('combobox', { name: 'Favourite food (optional)' })).toHaveValue('Oats');
  });

  it('returns keyboard focus to the Edit trigger after close', async () => {
    mockApi([makeHorse({ name: 'Poppy' })]);
    const app = renderApp();
    await screen.findByText('Poppy');
    const trigger = screen.getByRole('button', { name: 'Edit Poppy' });

    await app.user.click(trigger);
    expect(await screen.findByRole('dialog', { name: 'Edit horse' })).toBeVisible();
    await app.user.keyboard('{Escape}');

    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
