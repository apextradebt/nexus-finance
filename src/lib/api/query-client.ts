import { MutationCache, QueryClient } from '@tanstack/react-query';

const resolveErrorMessage = (resolver: string | ((error: unknown) => string) | undefined, error: unknown): string => {
  if (typeof resolver === 'function') return resolver(error);
  return resolver ?? 'Something went wrong';
};

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      const message = resolveErrorMessage(mutation.meta?.errorMessage, error);

      console.error(message);
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
