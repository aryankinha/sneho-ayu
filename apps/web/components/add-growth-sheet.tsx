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
import { api, extractApiError } from "@/lib/api";

export function AddGrowthSheet({
  open,
  onOpenChange,
  babyId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  babyId: string;
}) {
  const qc = useQueryClient();
  const [weight, setWeight] = useState("");
  const [length, setLength] = useState("");
  const [head, setHead] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/growth/${babyId}`, {
        weight: Number(weight),
        length: length ? Number(length) : undefined,
        headCircumference: head ? Number(head) : undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Growth recorded");
      qc.invalidateQueries({ queryKey: ["growth", babyId] });
      qc.invalidateQueries({ queryKey: ["dashboard", babyId] });
      setWeight("");
      setLength("");
      setHead("");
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
          <SheetTitle>Add growth measurement</SheetTitle>
          <SheetDescription>Track weight, length and head circumference.</SheetDescription>
        </SheetHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!weight) {
              toast.error("Weight is required.");
              return;
            }
            mutation.mutate();
          }}
          className="space-y-5 px-4 pb-4"
        >
          <div className="space-y-2">
            <Label htmlFor="weight">Weight (kg) *</Label>
            <Input
              id="weight"
              type="number"
              step="0.01"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="length">Length (cm)</Label>
              <Input
                id="length"
                type="number"
                step="0.1"
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="head">Head (cm)</Label>
              <Input
                id="head"
                type="number"
                step="0.1"
                value={head}
                onChange={(e) => setHead(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save measurement"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
