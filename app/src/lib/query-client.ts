import { QueryClient } from '@tanstack/react-query'

import { ApiError } from './api'

/** One cache for everything the screens read from Afterhours. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // A refusal (not signed in, not found, not allowed) won't change by asking again.
      retry: (n, e) => n < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
    },
  },
})
