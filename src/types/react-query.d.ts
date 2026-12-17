// react-query.d.ts
import '@tanstack/react-query';

type ErrorMessageResolver = string | ((error: unknown) => string);

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      errorMessage?: ErrorMessageResolver;
    };
  }
}
