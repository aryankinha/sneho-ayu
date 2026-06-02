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

export const AUTH_MODE = process.env.NEXT_PUBLIC_AUTH_MODE || "password";

// ─── Password-mode types (existing) ─────────────────────────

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

// ─── OTP-mode types ──────────────────────────────────────────

export interface SendOtpResponse {
  success: boolean;
  message: string;
  devOtp?: string;
}

export interface VerifyOtpResponse {
  success: boolean;
  data?: { signupToken: string; purpose: string };
  error?: string;
}

export interface CreatePinPayload {
  signupToken: string;
  pin: string;
  name: string;
  surname?: string;
  relation?: Relation;
}

// ─── Context ─────────────────────────────────────────────────

interface AuthContextValue {
  parent: Parent | null;
  accessToken: string | null;
  isLoading: boolean;
  // Password mode
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  // OTP mode
  sendOtp: (phone: string, purpose?: string) => Promise<SendOtpResponse>;
  verifyOtp: (phone: string, otp: string) => Promise<VerifyOtpResponse>;
  createPin: (payload: CreatePinPayload) => Promise<void>;
  loginWithPin: (phone: string, pin: string) => Promise<void>;
  forgotPin: (phone: string) => Promise<SendOtpResponse>;
  resetPin: (signupToken: string, newPin: string) => Promise<void>;
  // Shared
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

  // ─── Password-mode methods ──────────────────────────────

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

  // ─── OTP-mode methods ───────────────────────────────────

  const sendOtp = useCallback(
    async (phone: string, purpose = "signup"): Promise<SendOtpResponse> => {
      try {
        const res = await api.post<SendOtpResponse>("/auth/send-otp", {
          phone,
          purpose,
        });
        return res.data;
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [],
  );

  const verifyOtp = useCallback(
    async (phone: string, otp: string): Promise<VerifyOtpResponse> => {
      try {
        const res = await api.post<VerifyOtpResponse>("/auth/verify-otp", {
          phone,
          otp,
        });
        return res.data;
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [],
  );

  const createPin = useCallback(
    async (payload: CreatePinPayload) => {
      try {
        const res = await api.post<{
          success: boolean;
          data?: { accessToken: string; parent: Parent };
          error?: string;
        }>("/auth/create-pin", payload);
        if (!res.data.success || !res.data.data) {
          throw new Error(res.data.error ?? "Failed to create account");
        }
        setAccessToken(res.data.data.accessToken);
        persistParent(res.data.data.parent);
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [persistParent, setAccessToken],
  );

  const loginWithPin = useCallback(
    async (phone: string, pin: string) => {
      try {
        const res = await api.post<{
          success: boolean;
          data?: { accessToken: string; parent: Parent };
          error?: string;
        }>("/auth/login", { phone, pin });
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

  const forgotPin = useCallback(
    async (phone: string): Promise<SendOtpResponse> => {
      try {
        const res = await api.post<SendOtpResponse>("/auth/forgot-pin", {
          phone,
        });
        return res.data;
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [],
  );

  const resetPin = useCallback(
    async (signupToken: string, newPin: string) => {
      try {
        const res = await api.post<{
          success: boolean;
          data?: { accessToken: string; parent: Parent };
          error?: string;
        }>("/auth/reset-pin", { signupToken, newPin });
        if (!res.data.success || !res.data.data) {
          throw new Error(res.data.error ?? "Failed to reset PIN");
        }
        setAccessToken(res.data.data.accessToken);
        persistParent(res.data.data.parent);
      } catch (err) {
        throw new Error(extractApiError(err));
      }
    },
    [persistParent, setAccessToken],
  );

  // ─── Shared ──────────────────────────────────────────────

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
      sendOtp,
      verifyOtp,
      createPin,
      loginWithPin,
      forgotPin,
      resetPin,
      logout,
    }),
    [
      parent,
      isLoading,
      login,
      register,
      sendOtp,
      verifyOtp,
      createPin,
      loginWithPin,
      forgotPin,
      resetPin,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
