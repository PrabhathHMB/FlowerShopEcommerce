"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiFetch, refreshAccessToken } from "@/lib/api-client";
import { getAccessToken, setAccessToken } from "@/lib/auth-token";
import type { AuthSessionResponse, PublicUser } from "@/lib/types/auth";

export const AUTH_QUERY_KEY = ["auth", "session"] as const;

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: { email: string; password: string }) => Promise<AuthSessionResponse>;
  adminLogin: (input: { email: string; password: string }) => Promise<AuthSessionResponse>;
  register: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const sessionQuery = useQuery<PublicUser | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      if (getAccessToken()) {
        const res = await apiFetch<{ user: PublicUser }>("/users/me");
        return res.user;
      }
      const refreshed = await refreshAccessToken();
      return refreshed?.user ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const data = await apiFetch<AuthSessionResponse>("/auth/login", {
        method: "POST",
        body: input,
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
      return data;
    },
  });

  const adminLoginMutation = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const data = await apiFetch<AuthSessionResponse>("/auth/admin/login", {
        method: "POST",
        body: input,
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
      return data;
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone?: string;
    }) => {
      const data = await apiFetch<AuthSessionResponse>("/auth/register", {
        method: "POST",
        body: input,
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
      return data;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await apiFetch<{ message: string }>("/auth/logout", {
          method: "POST",
          skipAuthRefresh: true,
        });
      } finally {
        setAccessToken(null);
        queryClient.setQueryData(AUTH_QUERY_KEY, null);
        queryClient.removeQueries({
          predicate: (q) => q.queryKey[0] !== "auth",
        });
      }
    },
  });

  const refreshUser = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: sessionQuery.data ?? null,
      isAuthenticated: Boolean(sessionQuery.data),
      isLoading: sessionQuery.isLoading,
      login: (input) => loginMutation.mutateAsync(input),
      adminLogin: (input) => adminLoginMutation.mutateAsync(input),
      register: (input) => registerMutation.mutateAsync(input),
      logout: () => logoutMutation.mutateAsync(),
      refreshUser,
    }),
    [
      sessionQuery.data,
      sessionQuery.isLoading,
      loginMutation,
      adminLoginMutation,
      registerMutation,
      logoutMutation,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthStateProvider>{children}</AuthStateProvider>
    </QueryClientProvider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AppProviders");
  }
  return ctx;
}
