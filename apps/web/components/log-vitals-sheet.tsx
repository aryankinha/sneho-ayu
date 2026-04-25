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

export function LogVitalsSheet({
  open,
  onOpenChange,
  babyId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  babyId: string;
}) {
  const qc = useQueryClient();
  const [temperature, setTemperature] = useState("");
  const [wetDiapers, setWetDiapers] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [kmcMinutes, setKmcMinutes] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/vitals/${babyId}`, {
        temperature: temperature ? Number(temperature) : undefined,
        wetDiapers: wetDiapers ? Number(wetDiapers) : undefined,
        sleepHours: sleepHours ? Number(sleepHours) : undefined,
        kmcMinutes: kmcMinutes ? Number(kmcMinutes) : undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Vitals logged");
      qc.invalidateQueries({ queryKey: ["dashboard", babyId] });
      qc.invalidateQueries({ queryKey: ["vitals", babyId] });
      setTemperature("");
      setWetDiapers("");
      setSleepHours("");
      setKmcMinutes("");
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
          <SheetTitle>Log vitals</SheetTitle>
          <SheetDescription>Record today&rsquo;s observations.</SheetDescription>
        </SheetHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-5 px-4 pb-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="temp">Temperature (°C)</Label>
              <Input
                id="temp"
                type="number"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                placeholder="36.8"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="diapers">Wet diapers</Label>
              <Input
                id="diapers"
                type="number"
                inputMode="numeric"
                value={wetDiapers}
                onChange={(e) => setWetDiapers(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sleep">Sleep (hours)</Label>
              <Input
                id="sleep"
                type="number"
                step="0.1"
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kmc">KMC (minutes)</Label>
              <Input
                id="kmc"
                type="number"
                inputMode="numeric"
                value={kmcMinutes}
                onChange={(e) => setKmcMinutes(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save vitals"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
