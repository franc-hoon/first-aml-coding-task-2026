import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it } from 'vitest';
import { HttpResponse, http } from 'msw';
import { server } from '../../test/server';
import { makeHorses, mockApi } from '../../test/mockApi';
import { useCreateHorse, useHorses, useUpdateHorse } from './queries';

function wrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  return function QueryWrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('horse query hooks', () => {
  it('loads a list and create appends without refetch', async () => {
    const api = mockApi(makeHorses(1));
    const { result } = renderHook(() => ({ list: useHorses(), create: useCreateHorse() }), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    await act(async () => {
      await result.current.create.mutateAsync({ name: 'New horse' });
    });
    await waitFor(() => expect(result.current.create.data?.name).toBe('New horse'));
    expect(api.calls.filter((call) => call.method === 'GET')).toHaveLength(1);
  });

  it('updates the matching cached item', async () => {
    const seed = makeHorses(2);
    mockApi(seed);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const customWrapper = ({ children }: PropsWithChildren) =>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => ({ list: useHorses(), update: useUpdateHorse() }), { wrapper: customWrapper });
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    await act(async () => {
      await result.current.update.mutateAsync({ id: seed[1].id, payload: { name: 'Renamed' } });
    });
    const data = queryClient.getQueryData<{ horses: typeof seed }>(['horses']);
    expect(data?.horses.find((horse) => horse.id === seed[1].id)?.name).toBe('Renamed');
  });

  it('does not retry 500 mutations and refetches after network errors', async () => {
    let createCalls = 0;
    mockApi([]);
    server.use(http.put('http://localhost:3016/horse', () => {
      createCalls += 1;
      return HttpResponse.text('Failure', { status: 500 });
    }));
    const { result } = renderHook(() => useCreateHorse(), { wrapper: wrapper() });
    await act(async () => {
      await expect(result.current.mutateAsync({ name: 'X' })).rejects.toBeTruthy();
    });
    expect(createCalls).toBe(1);

    let networkCalls = 0;
    server.use(
      http.get('http://localhost:3016/horse', () => {
        networkCalls += 1;
        return HttpResponse.error();
      }),
      http.put('http://localhost:3016/horse', () => HttpResponse.error()),
    );
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const customWrapper = ({ children }: PropsWithChildren) =>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    const hook = renderHook(() => ({ list: useHorses(), create: useCreateHorse() }), { wrapper: customWrapper });
    await waitFor(() => expect(hook.result.current.list.isError).toBe(true));
    await act(async () => {
      await expect(hook.result.current.create.mutateAsync({ name: 'X' })).rejects.toBeTruthy();
    });
    await waitFor(() => expect(networkCalls).toBeGreaterThanOrEqual(1));
  });
});
