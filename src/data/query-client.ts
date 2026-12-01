import {
  QueryClient,
  defaultShouldDehydrateQuery,
  type QueryClientConfig,
} from "@tanstack/react-query";

export type CreateQueryClientOptions = {
  /** How long data stays fresh. Defaults to 60 s. */
  staleTime?: number;
  /** How long unused data stays cached. Defaults to 30 min. */
  gcTime?: number;
  /** False for errors a retry can't fix (validation, auth). Defaults to retrying everything. */
  isRetryable?: (error: unknown) => boolean;
  /** Retries per query. Defaults to 2. */
  maxRetries?: number;
  /** Extra defaults merged over these. */
  config?: QueryClientConfig;
};

/**
 * A QueryClient with sensible defaults for list screens.
 */
export function createQueryClient({
  staleTime = 60 * 1000,
  gcTime = 30 * 60 * 1000,
  isRetryable = () => true,
  maxRetries = 2,
  config,
}: CreateQueryClientOptions = {}) {
  return new QueryClient({
    ...config,
    defaultOptions: {
      ...config?.defaultOptions,
      queries: {
        staleTime,
        gcTime,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          isRetryable(error) && failureCount < maxRetries,
        ...config?.defaultOptions?.queries,
      },
      mutations: { retry: false, ...config?.defaultOptions?.mutations },
      dehydrate: {
        // Server rendering: also stream queries still pending.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
        ...config?.defaultOptions?.dehydrate,
      },
    },
  });
}
