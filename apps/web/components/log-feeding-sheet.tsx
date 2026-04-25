"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { api, extractApiError } from "@/lib/api";
import type { FeedingType } from "@/lib/types";

const TYPES: { value: FeedingType; label: string; emoji: string }[] = [
  { value: "BREASTFEED", label: "Breastfeed", emoji: "🤱" },
  { value: "FORMULA", label: "Formula", emoji: "🍼" },
  { value: "EXPRESSED", label: "Expressed", emoji: "💧" },
];

export function LogFeedingSheet({
  open,
  onOpenChange,
  babyId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  babyId: string;
}) {
  const qc = useQueryClient();
  const [type, setType] = useState<FeedingType>("BREASTFEED");
  const [duration, setDuration] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/feeding/${babyId}`, {
        type,
        durationMinutes: duration ? Number(duration) : undefined,
        amountMl: amount ? Number(amount) : undefined,
        notes: notes || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Feeding logged");
      qc.invalidateQueries({ queryKey: ["dashboard", babyId] });
      qc.invalidateQueries({ queryKey: ["feeding", babyId] });
      setDuration("");
      setAmount("");
      setNotes("");
      onOpenChange(false);
    },
    onError: (err) => toast.error(extractApiError(err)),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-2xl sm:max-w-md sm:mx-auto sm:rounded-2xl"
      >
        <SheetHeader>
          <SheetTitle>Log feeding</SheetTitle>
          <SheetDescription>Record what your baby just had.</SheetDescription>
        </SheetHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-5 px-4 pb-4"
        >
          <div className="space-y-2">
            <Label>Type</Label>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border px-2 py-3 transition",
                    type === t.value
                      ? "border-primary bg-primary-50"
                      : "border-border bg-surface hover:border-primary/40",
                  )}
                >
                  <span className="text-xl">{t.emoji}</span>
                  <span className="text-xs font-medium">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (min)</Label>
              <Input
                id="duration"
                type="number"
                inputMode="numeric"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (ml)</Label>
              <Input
                id="amount"
                type="number"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save feeding"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
