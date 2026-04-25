"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { api, configureApiClient, extractApiError, silentRefresh } from "./api";
import type { Parent, Relation } from "./types";

export interface RegisterPayload {
  name: string;
  surname: string;
  email: string;
  password: string;
  phone: string;
  relation: Relation;
  age?: number;
  homeAddress?: string;
  city?: string;
  district?: string;
  state?: string;
  aadhaar?: string;
}

interface AuthContextValue {
  parent: Parent | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const tokenRef = useRef<string | null>(null);
  const [parent, setParent] = useState<Parent | null>(null);
  const [, forceRender] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const setAccessToken = useCallback((token: string | null) => {
    tokenRef.current = token;
    forceRender((n) => n + 1);
  }, []);

  const getAccessToken = useCallback(() => tokenRef.current, []);

  const handleAuthFailure = useCallback(() => {
    tokenRef.current = null;
    setParent(null);
    if (typeof window !== "undefined") {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    configureApiClient({
      getAccessToken,
      setAccessToken,
      onAuthFailure: handleAuthFailure,
    });
  }, [getAccessToken, setAccessToken, handleAuthFailure]);

  // Bootstrap on mount: try silent refresh
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await silentRefresh();
      if (cancelled) return;
      if (token) {
        try {
          const stored =
            typeof window !== "undefined"
              ? window.localStorage.getItem("snehoayu_parent")
              : null;
          if (stored) setParent(JSON.parse(stored) as Parent);
        } catch {
          // ignore
        }
      }
      setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistParent = useCallback((p: Parent | null) => {
    setParent(p);
    if (typeof window === "undefined") return;
    if (p) window.localStorage.setItem("snehoayu_parent", JSON.stringify(p));
    else window.localStorage.removeItem("snehoayu_parent");
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await api.post<{
          success: boolean;
          data?: { accessToken: string; parent: Parent };
          error?: string;
        }>("/auth/login", { email, password });
        if (!res.data.success || !res.data.data) {
          throw new Error(res.data.error ?? "Login failed");
        }
        setAccessToken(res.data.data.accessToken);
        persistParent(res.data.data.parent);
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [persistParent, setAccessToken],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      try {
        const res = await api.post<{
          success: boolean;
          data?: { accessToken: string; parent: Parent };
          error?: string;
        }>("/auth/register", payload);
        if (!res.data.success || !res.data.data) {
          throw new Error(res.data.error ?? "Registration failed");
        }
        setAccessToken(res.data.data.accessToken);
        persistParent(res.data.data.parent);
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [persistParent, setAccessToken],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore
    }
    setAccessToken(null);
    persistParent(null);
    router.replace("/login");
  }, [persistParent, router, setAccessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      parent,
      accessToken: tokenRef.current,
      isLoading,
      login,
      register,
      logout,
    }),
    [parent, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
