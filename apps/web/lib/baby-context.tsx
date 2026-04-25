"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useAuth } from "./auth";
import type { Baby } from "./types";

interface BabyContextValue {
  babies: Baby[];
  selectedBabyId: string | null;
  selectedBaby: Baby | null;
  setSelectedBabyId: (id: string) => void;
  isLoading: boolean;
  refetch: () => void;
}

const BabyContext = createContext<BabyContextValue | null>(null);

const STORAGE_KEY = "snehoayu_selected_baby";

export function BabyProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, isLoading: authLoading } = useAuth();
  const [selectedBabyId, setSelectedBabyIdState] = useState<string | null>(null);

  const enabled = !authLoading && !!accessToken;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["babies"],
    enabled,
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: Baby[] }>("/baby");
      return res.data.data ?? [];
    },
  });

  const babies = useMemo(() => data ?? [], [data]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) setSelectedBabyIdState(stored);
  }, []);

  useEffect(() => {
    if (babies.length === 0) return;
    if (!selectedBabyId || !babies.some((b) => b.id === selectedBabyId)) {
      const firstId = babies[0]!.id;
      setSelectedBabyIdState(firstId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, firstId);
      }
    }
  }, [babies, selectedBabyId]);

  const setSelectedBabyId = useCallback((id: string) => {
    setSelectedBabyIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const selectedBaby = useMemo(
    () => babies.find((b) => b.id === selectedBabyId) ?? null,
    [babies, selectedBabyId],
  );

  const value = useMemo<BabyContextValue>(
    () => ({
      babies,
      selectedBabyId,
      selectedBaby,
      setSelectedBabyId,
      isLoading,
      refetch,
    }),
    [babies, selectedBabyId, selectedBaby, setSelectedBabyId, isLoading, refetch],
  );

  return <BabyContext.Provider value={value}>{children}</BabyContext.Provider>;
}

export function useBaby(): BabyContextValue {
  const ctx = useContext(BabyContext);
  if (!ctx) throw new Error("useBaby must be used within BabyProvider");
  return ctx;
}
