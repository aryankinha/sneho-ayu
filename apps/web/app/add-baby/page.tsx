"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Baby as BabyIcon, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, extractApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { AuthGuard } from "@/components/auth-guard";
import type { Baby, BirthCondition, Gender } from "@/lib/types";

const GENDERS: { value: Gender; label: string; emoji: string }[] = [
  { value: "MALE", label: "Boy", emoji: "👦" },
  { value: "FEMALE", label: "Girl", emoji: "👧" },
  { value: "OTHER", label: "Other", emoji: "👶" },
];

const CONDITIONS: { value: BirthCondition; label: string; desc: string }[] = [
  { value: "NORMAL", label: "Healthy term", desc: "Born after 37 weeks" },
  { value: "PRETERM", label: "Preterm", desc: "Born before 37 weeks" },
  { value: "LOW_WEIGHT", label: "Low birth weight", desc: "Less than 2.5 kg" },
  { value: "NICU", label: "NICU stay", desc: "Needed intensive care" },
];

function AddBabyForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [birthWeight, setBirthWeight] = useState("");
  const [birthLength, setBirthLength] = useState("");
  const [gestationalAge, setGestationalAge] = useState("");
  const [birthCondition, setBirthCondition] = useState<BirthCondition | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!gender || !birthCondition) {
      toast.error("Please select gender and birth condition.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; data?: Baby; error?: string }>("/baby", {
        name,
        gender,
        dateOfBirth,
        birthWeight: birthWeight ? Number(birthWeight) : undefined,
        birthLength: birthLength ? Number(birthLength) : undefined,
        gestationalAge: gestationalAge ? Number(gestationalAge) : undefined,
        birthCondition,
      });
      if (!res.data.success) throw new Error(res.data.error ?? "Failed to add baby");
      await qc.invalidateQueries({ queryKey: ["babies"] });
      toast.success(`${name} added!`);
      router.replace("/dashboard");
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-6 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md space-y-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Heart className="h-4 w-4" fill="currentColor" />
          </div>
          <span className="text-base font-semibold">SnehoAyu</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <BabyIcon className="h-5 w-5" />
            <span className="text-xs font-medium uppercase tracking-wider">Add baby</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Tell us about your little one</h1>
          <p className="text-sm text-muted-foreground">
            We&rsquo;ll set up a personalised dashboard with feeding, growth and vaccine reminders.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Baby&rsquo;s name *</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label>Gender *</Label>
            <div className="grid grid-cols-3 gap-2">
              {GENDERS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGender(g.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border px-3 py-3 transition",
                    gender === g.value
                      ? "border-primary bg-primary-50"
                      : "border-border bg-surface hover:border-primary/40",
                  )}
                >
                  <span className="text-2xl">{g.emoji}</span>
                  <span className="text-xs font-medium">{g.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="dob">Date of birth *</Label>
            <Input
              id="dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              required
              max={new Date().toISOString().split("T")[0]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="weight">Birth weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.01"
                value={birthWeight}
                onChange={(e) => setBirthWeight(e.target.value)}
                placeholder="3.2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="length">Length (cm)</Label>
              <Input
                id="length"
                type="number"
                step="0.1"
                value={birthLength}
                onChange={(e) => setBirthLength(e.target.value)}
                placeholder="50"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="gest">Gestational age (weeks)</Label>
            <Input
              id="gest"
              type="number"
              value={gestationalAge}
              onChange={(e) => setGestationalAge(e.target.value)}
              placeholder="40"
            />
          </div>

          <div className="space-y-2">
            <Label>Birth condition *</Label>
            <div className="grid grid-cols-2 gap-2">
              {CONDITIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setBirthCondition(c.value)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition",
                    birthCondition === c.value
                      ? "border-primary bg-primary-50"
                      : "border-border bg-surface hover:border-primary/40",
                  )}
                >
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{c.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add baby"}
          </Button>
        </form>
      </div>
    </main>
  );
}

export default function AddBabyPage() {
  return (
    <AuthGuard>
      <AddBabyForm />
    </AuthGuard>
  );
}
