"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBaby } from "@/lib/baby-context";
import { api } from "@/lib/api";
import type { GrowthRecord } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { AddGrowthSheet } from "@/components/add-growth-sheet";
import { formatDate } from "@/lib/utils/dates";

export default function GrowthPage() {
  const { selectedBaby } = useBaby();
  const [open, setOpen] = useState(false);
  const babyId = selectedBaby?.id ?? null;

  const { data, isLoading } = useQuery({
    queryKey: ["growth", babyId],
    enabled: !!babyId,
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: GrowthRecord[] }>(
        `/growth/${babyId}`,
      );
      return res.data.data ?? [];
    },
  });

  const records = data ?? [];
  const chartData = [...records]
    .sort((a, b) => +new Date(a.recordedAt) - +new Date(b.recordedAt))
    .map((r) => ({
      date: new Date(r.recordedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      weight: r.weight,
      length: r.length ?? null,
    }));

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Growth</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {selectedBaby?.name ?? "Baby"}&rsquo;s growth
          </h1>
        </div>
        {babyId && (
          <Button onClick={() => setOpen(true)} size="sm">
            <Plus className="h-4 w-4" />
            Add
          </Button>
        )}
      </header>

      {!selectedBaby ? (
        <EmptyState icon={TrendingUp} title="Select a baby first" />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : records.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No measurements yet"
          description="Add the first measurement to start tracking growth over time."
          action={
            <Button onClick={() => setOpen(true)} size="sm">
              <Plus className="h-4 w-4" />
              Add measurement
            </Button>
          }
        />
      ) : (
        <>
          <Card>
            <CardContent className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Weight over time</h2>
                <span className="text-xs text-muted-foreground">kg</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#f1f1f0" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#78716c" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#78716c" }}
                      axisLine={false}
                      tickLine={false}
                      width={32}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e7e5e4",
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="#f43f5e"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#f43f5e", strokeWidth: 0 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <h2 className="px-4 pt-4 text-sm font-semibold">All measurements</h2>
              <ul className="divide-y divide-border">
                {[...records]
                  .sort((a, b) => +new Date(b.recordedAt) - +new Date(a.recordedAt))
                  .map((r) => (
                    <li key={r.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{r.weight} kg</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(r.recordedAt)}
                          {r.length ? ` · ${r.length} cm` : ""}
                          {r.headCircumference ? ` · head ${r.headCircumference} cm` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}

      {babyId && <AddGrowthSheet open={open} onOpenChange={setOpen} babyId={babyId} />}
    </div>
  );
}
