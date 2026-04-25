"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Baby as BabyIcon,
  CheckSquare,
  ChevronRight,
  Droplet,
  Milk,
  Moon,
  Plus,
  Ruler,
  Syringe,
  Thermometer,
  TrendingUp,
} from "lucide-react";
import { useBaby } from "@/lib/baby-context";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { LogFeedingSheet } from "@/components/log-feeding-sheet";
import { LogVitalsSheet } from "@/components/log-vitals-sheet";
import { AddGrowthSheet } from "@/components/add-growth-sheet";
import { BabySwitcher } from "@/components/baby-switcher";
import { cn } from "@/lib/utils";
import { formatBabyAge, formatTime, daysUntil } from "@/lib/utils/dates";

const STATUS_STYLES = {
  GOOD: {
    bg: "bg-secondary-50 border-secondary-100",
    pill: "bg-secondary-100 text-secondary-600",
    label: "Healthy",
    description: "All vitals look good. Keep going!",
    emoji: "🌿",
  },
  OBSERVE: {
    bg: "bg-amber-50 border-amber-100",
    pill: "bg-amber-100 text-amber-700",
    label: "Watch closely",
    description: "Some indicators need attention.",
    emoji: "👀",
  },
  DANGER: {
    bg: "bg-rose-50 border-rose-100",
    pill: "bg-rose-100 text-rose-700",
    label: "Needs care",
    description: "Please consult your doctor.",
    emoji: "⚠️",
  },
} as const;

export default function DashboardPage() {
  const { selectedBaby, isLoading: babiesLoading } = useBaby();
  const { parent } = useAuth();
  const [logFeed, setLogFeed] = useState(false);
  const [logVit, setLogVit] = useState(false);
  const [logGrow, setLogGrow] = useState(false);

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

  if (babiesLoading) {
    return <DashboardSkeleton />;
  }

  if (!selectedBaby) {
    return (
      <EmptyState
        icon={BabyIcon}
        title="No baby yet"
        description="Add your little one to begin tracking feeds, growth, and vaccines."
        action={
          <Button asChild>
            <Link href="/add-baby">
              <Plus className="h-4 w-4" />
              Add baby
            </Link>
          </Button>
        }
        className="mt-10"
      />
    );
  }

  const status = data ? STATUS_STYLES[data.babyStatus] : STATUS_STYLES.GOOD;
  const checklistPct =
    data && data.checklist.total > 0
      ? Math.round((data.checklist.completed / data.checklist.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {greetingFor(new Date())}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Hi {parent?.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p className="text-sm text-muted-foreground">
          Here&rsquo;s how {selectedBaby.name} is doing today.
        </p>
      </header>

      {/* Baby switcher (mobile only — sidebar has it on desktop) */}
      <div className="lg:hidden">
        <BabySwitcher />
      </div>

      {/* Status card */}
      {isLoading || !data ? (
        <Skeleton className="h-32 w-full rounded-2xl" />
      ) : (
        <Card className={cn("border-2", status.bg)}>
          <CardContent className="flex items-start gap-4 p-5">
            <div className="text-3xl leading-none">{status.emoji}</div>
            <div className="flex-1 space-y-1">
              <Badge className={cn("rounded-full border-0 font-medium", status.pill)}>
                {status.label}
              </Badge>
              <p className="text-sm text-foreground">{status.description}</p>
              <p className="text-xs text-muted-foreground">
                {selectedBaby.name} · {formatBabyAge(selectedBaby.dateOfBirth)}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Quick log</h2>
        <div className="grid grid-cols-2 gap-3">
          <QuickAction
            icon={Milk}
            label="Feeding"
            color="bg-primary-50 text-primary-600"
            onClick={() => setLogFeed(true)}
          />
          <QuickAction
            icon={Thermometer}
            label="Vitals"
            color="bg-amber-50 text-amber-600"
            onClick={() => setLogVit(true)}
          />
          <QuickAction
            icon={Ruler}
            label="Growth"
            color="bg-secondary-50 text-secondary-600"
            onClick={() => setLogGrow(true)}
          />
          <QuickAction
            icon={CheckSquare}
            label="Checklist"
            color="bg-blue-50 text-blue-600"
            href="/checklist"
          />
        </div>
      </section>

      {/* Today */}
      {data && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Today</h2>
          <Card>
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Care checklist</span>
                  <span className="text-muted-foreground">
                    {data.checklist.completed} / {data.checklist.total}
                  </span>
                </div>
                <Progress value={checklistPct} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat
                  icon={Milk}
                  label="Feeds"
                  value={String(data.feeding.count)}
                  hint={
                    data.feeding.lastFeedTime
                      ? `last ${formatTime(data.feeding.lastFeedTime)}`
                      : "no feeds yet"
                  }
                />
                <Stat
                  icon={Thermometer}
                  label="Temp"
                  value={
                    data.vitals?.temperature !== undefined && data.vitals?.temperature !== null
                      ? `${data.vitals.temperature}°`
                      : "—"
                  }
                />
                <Stat
                  icon={Droplet}
                  label="Diapers"
                  value={
                    data.vitals?.wetDiapers !== undefined && data.vitals?.wetDiapers !== null
                      ? String(data.vitals.wetDiapers)
                      : "—"
                  }
                />
                <Stat
                  icon={Moon}
                  label="Sleep"
                  value={
                    data.vitals?.sleepHours !== undefined && data.vitals?.sleepHours !== null
                      ? `${data.vitals.sleepHours}h`
                      : "—"
                  }
                />
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Highlights row */}
      {data && (
        <section className="grid gap-3 sm:grid-cols-2">
          <HighlightCard
            href="/immunization"
            icon={Syringe}
            iconBg="bg-primary-50 text-primary-600"
            title="Next vaccine"
            primary={data.nextVaccination?.name ?? "All caught up"}
            secondary={
              data.nextVaccination
                ? formatVaccineDue(data.nextVaccination.scheduledDate)
                : "No upcoming vaccines"
            }
          />
          <HighlightCard
            href="/growth"
            icon={TrendingUp}
            iconBg="bg-secondary-50 text-secondary-600"
            title="Latest growth"
            primary={
              data.growth.latest
                ? `${data.growth.latest.weight} kg`
                : "No measurements yet"
            }
            secondary={
              data.growth.latest && data.growth.previous
                ? `${growthDelta(data.growth.latest.weight, data.growth.previous.weight)} since last`
                : data.growth.latest
                  ? "First measurement"
                  : "Add one to begin"
            }
          />
        </section>
      )}

      {/* Danger signs link */}
      <Link
        href="/danger-signs"
        className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50 p-4 transition hover:border-rose-200"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-medium">Know the danger signs</p>
            <p className="text-xs text-muted-foreground">When to call the doctor immediately</p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-rose-600" />
      </Link>

      {/* Sheets */}
      {babyId && (
        <>
          <LogFeedingSheet open={logFeed} onOpenChange={setLogFeed} babyId={babyId} />
          <LogVitalsSheet open={logVit} onOpenChange={setLogVit} babyId={babyId} />
          <AddGrowthSheet open={logGrow} onOpenChange={setLogGrow} babyId={babyId} />
        </>
      )}
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  color,
  onClick,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
  onClick?: () => void;
  href?: string;
}) {
  const inner = (
    <>
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-full", color)}>
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-sm font-medium">{label}</span>
      <Plus className="ml-auto h-4 w-4 text-muted-foreground" />
    </>
  );
  const cls =
    "flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-left transition hover:border-primary/40 hover:shadow-sm";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="text-lg font-semibold tracking-tight">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function HighlightCard({
  href,
  icon: Icon,
  iconBg,
  title,
  primary,
  secondary,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  title: string;
  primary: string;
  secondary: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-full", iconBg)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="mt-0.5 text-sm font-semibold">{primary}</p>
          <p className="text-xs text-muted-foreground">{secondary}</p>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}

function greetingFor(d: Date) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatVaccineDue(iso: string) {
  const days = daysUntil(iso);
  if (days < 0) return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 14) return `In ${days} days`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function growthDelta(latest: number, previous: number) {
  const d = latest - previous;
  const sign = d > 0 ? "+" : "";
  return `${sign}${d.toFixed(2)} kg`;
}
