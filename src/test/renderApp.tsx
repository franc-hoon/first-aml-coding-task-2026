import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

export function renderApp(horseTimeoutMs?: number) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <App horseTimeoutMs={horseTimeoutMs} />
    </QueryClientProvider>,
  );

  return {
    ...result,
    queryClient,
    user: userEvent.setup(),
  };
}
