"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { useState, type ReactNode } from "react";
import superjson from "superjson";
import { trpc } from "@/lib/trpc/client";

const getBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:3000";
};

const REFRESH_ENDPOINT = "/api/trpc/auth.refreshToken";

const isRefreshRequest = (input: RequestInfo | URL): boolean => {
  const urlString =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  return urlString.includes("auth.refreshToken");
};

const isAuthPublicMutation = (input: RequestInfo | URL): boolean => {
  const urlString =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  return (
    urlString.includes("auth.login") ||
    urlString.includes("auth.register") ||
    urlString.includes("auth.verifyOTP") ||
    urlString.includes("auth.resendOTP")
  );
};

let refreshInFlight: Promise<boolean> | null = null;

const tryRefreshTokens = async (): Promise<boolean> => {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${getBaseUrl()}${REFRESH_ENDPOINT}`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ json: null }),
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
};

const fetchWithTokenRefresh: typeof fetch = async (input, init) => {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
  });

  if (
    response.status !== 401 ||
    isRefreshRequest(input) ||
    isAuthPublicMutation(input)
  ) {
    return response;
  }

  const refreshed = await tryRefreshTokens();
  if (!refreshed) {
    return response;
  }

  return fetch(input, {
    ...init,
    credentials: "include",
  });
};

export const TRPCProvider = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: false,
          },
        },
      }),
  );

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: `${getBaseUrl()}/api/trpc`,
          transformer: superjson,
          fetch: fetchWithTokenRefresh,
        }),
      ],
    }),
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
};

