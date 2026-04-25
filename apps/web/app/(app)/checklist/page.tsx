"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckSquare, Heart, Moon, Stethoscope, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useBaby } from "@/lib/baby-context";
import { api, extractApiError } from "@/lib/api";
import type { ChecklistCategory, ChecklistResponse } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";

const CATEGORY_META: Record<
  ChecklistCategory,
  { label: string; Icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  FEEDING: { label: "Feeding", Icon: Heart, color: "bg-primary-50 text-primary-600" },
  SLEEP: { label: "Sleep & Comfort", Icon: Moon, color: "bg-blue-50 text-blue-600" },
  HEALTH: { label: "Health", Icon: Stethoscope, color: "bg-secondary-50 text-secondary-600" },
  OTHER: { label: "Other", Icon: Sparkles, color: "bg-amber-50 text-amber-600" },
};

export default function ChecklistPage() {
  const { selectedBaby } = useBaby();
  const qc = useQueryClient();
  const babyId = selectedBaby?.id ?? null;

  const { data, isLoading } = useQuery({
    queryKey: ["checklist", babyId],
    enabled: !!babyId,
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: ChecklistResponse }>(
        `/checklist/${babyId}`,
      );
      return res.data.data;
    },
  });

  const toggle = useMutation({
    mutationFn: async ({ itemId, completed }: { itemId: string; completed: boolean }) => {
      const res = await api.patch(`/checklist/${babyId}/items/${itemId}`, { completed });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["checklist", babyId] });
      qc.invalidateQueries({ queryKey: ["dashboard", babyId] });
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  const grouped = useMemo(() => {
    const map: Record<ChecklistCategory, ChecklistResponse["items"]> = {
      FEEDING: [],
      SLEEP: [],
      HEALTH: [],
      OTHER: [],
    };
    data?.items.forEach((item) => {
      map[item.category].push(item);
    });
    return map;
  }, [data]);

  const pct = data && data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Today</p>
        <h1 className="text-2xl font-semibold tracking-tight">Care checklist</h1>
        <p className="text-sm text-muted-foreground">
          Tick off each routine as you complete it.
        </p>
      </header>

      {!selectedBaby ? (
        <EmptyState icon={CheckSquare} title="Select a baby first" />
      ) : isLoading || !data ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : (
        <>
          {/* Progress ring (simple linear progress for compactness) */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">{pct}%</p>
                  <p className="text-xs text-muted-foreground">
                    {data.completed} of {data.total} tasks done
                  </p>
                </div>
                <span className="text-2xl">{pct === 100 ? "🎉" : "💪"}</span>
              </div>
              <Progress value={pct} className="h-2" />
            </CardContent>
          </Card>

          {(Object.keys(CATEGORY_META) as ChecklistCategory[]).map((cat) => {
            const items = grouped[cat];
            if (items.length === 0) return null;
            const meta = CATEGORY_META[cat];
            return (
              <section key={cat} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full",
                      meta.color,
                    )}
                  >
                    <meta.Icon className="h-3.5 w-3.5" />
                  </div>
                  <h2 className="text-sm font-semibold">{meta.label}</h2>
                </div>
                <Card>
                  <CardContent className="p-0">
                    <ul className="divide-y divide-border">
                      {items.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() =>
                              toggle.mutate({ itemId: item.id, completed: !item.completed })
                            }
                            className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-muted/50"
                          >
                            <div
                              className={cn(
                                "flex h-5 w-5 items-center justify-center rounded-md border transition",
                                item.completed
                                  ? "border-secondary bg-secondary text-white"
                                  : "border-border bg-surface",
                              )}
                            >
                              {item.completed && (
                                <svg
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  className="h-3 w-3"
                                  stroke="currentColor"
                                  strokeWidth={3}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M3 8l3.5 3.5L13 5" />
                                </svg>
                              )}
                            </div>
                            <span
                              className={cn(
                                "flex-1 text-sm",
                                item.completed && "text-muted-foreground line-through",
                              )}
                            >
                              {item.label}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
