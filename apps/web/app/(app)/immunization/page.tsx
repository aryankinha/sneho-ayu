"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { CalendarClock, Syringe } from "lucide-react";
import { useBaby } from "@/lib/baby-context";
import { api } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { formatDate, daysUntil } from "@/lib/utils/dates";

export default function ImmunizationPage() {
  const { selectedBaby } = useBaby();
  const babyId = selectedBaby?.id ?? null;

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", babyId],
    enabled: !!babyId,
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: DashboardData }>(
        `/dashboard/${babyId}`,
      );
      return res.data.data;
    },
  });

  const next = data?.nextVaccination;
  const due = next ? daysUntil(next.scheduledDate) : null;
  const isOverdue = due !== null && due < 0;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Vaccines</p>
        <h1 className="text-2xl font-semibold tracking-tight">Immunisation</h1>
        <p className="text-sm text-muted-foreground">
          Stay on schedule with India&rsquo;s recommended vaccines.
        </p>
      </header>

      {!selectedBaby ? (
        <EmptyState icon={Syringe} title="Select a baby first" />
      ) : isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : !next ? (
        <EmptyState
          icon={Syringe}
          title="All caught up"
          description="There are no upcoming vaccines on your schedule right now."
        />
      ) : (
        <Card
          className={
            isOverdue
              ? "border-2 border-rose-200 bg-rose-50"
              : "border-2 border-primary-100 bg-primary-50/40"
          }
        >
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <div
                className={
                  "flex h-12 w-12 items-center justify-center rounded-full " +
                  (isOverdue ? "bg-rose-100 text-rose-600" : "bg-primary-100 text-primary-600")
                }
              >
                <Syringe className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <Badge
                  className={
                    "rounded-full border-0 " +
                    (isOverdue
                      ? "bg-rose-200 text-rose-800"
                      : "bg-primary-100 text-primary-700")
                  }
                >
                  Next vaccine
                </Badge>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">{next.name}</h2>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarClock className="h-4 w-4" />
              {isOverdue ? (
                <span className="font-medium text-rose-700">
                  Overdue by {Math.abs(due!)} day{Math.abs(due!) === 1 ? "" : "s"} ·{" "}
                  {formatDate(next.scheduledDate)}
                </span>
              ) : due === 0 ? (
                <span className="font-medium text-foreground">Due today</span>
              ) : (
                <span>
                  In {due} day{due === 1 ? "" : "s"} · {formatDate(next.scheduledDate)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Visit your nearest health centre or paediatrician on or before this date.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">Coming soon</p>
        <p>
          A complete vaccination schedule view with history, reminders and certificates is on the
          way. For now, we surface only the next due vaccine — see the{" "}
          <Link href="/dashboard" className="text-primary hover:underline">
            dashboard
          </Link>{" "}
          for a quick view.
        </p>
      </div>
    </div>
  );
}
