"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth, type RegisterPayload } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INDIAN_STATES } from "@/lib/utils/states";
import { cn } from "@/lib/utils";
import type { Relation } from "@/lib/types";

const TOTAL_STEPS = 3;

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState<Relation>("MOTHER");

  // Step 2 (location)
  const [age, setAge] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");

  // Step 3 (security/aadhaar — optional)
  const [aadhaar, setAadhaar] = useState("");

  function step1Valid() {
    return name && email && password.length >= 6 && phone && relation;
  }

  function next() {
    if (step === 1 && !step1Valid()) {
      toast.error("Fill all required fields (password ≥ 6 chars).");
      return;
    }
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function prev() {
    setStep((s) => Math.max(1, s - 1));
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const payload: RegisterPayload = {
        name,
        surname,
        email,
        password,
        phone,
        relation,
        age: age ? Number(age) : undefined,
        homeAddress: homeAddress || undefined,
        city: city || undefined,
        district: district || undefined,
        state: state || undefined,
        aadhaar: aadhaar || undefined,
      };
      await register(payload);
      toast.success("Account created!");
      router.replace("/add-baby");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  const progress = (step / TOTAL_STEPS) * 100;

  return (
    <main className="min-h-screen bg-background px-6 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md space-y-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Heart className="h-4 w-4" fill="currentColor" />
          </div>
          <span className="text-base font-semibold">SnehoAyu</span>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Step {step} of {TOTAL_STEPS}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>

        {step === 1 && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
              <p className="text-sm text-muted-foreground">Tell us a little about you.</p>
            </div>

            <div className="space-y-2">
              <Label>I am the baby&rsquo;s</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["MOTHER", "FATHER", "GUARDIAN"] as Relation[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRelation(r)}
                    className={cn(
                      "rounded-lg border px-3 py-2.5 text-sm font-medium transition",
                      relation === r
                        ? "border-primary bg-primary-50 text-primary-600"
                        : "border-border bg-surface text-muted-foreground hover:border-primary/40",
                    )}
                  >
                    {r.charAt(0) + r.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="name">First name *</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="surname">Last name</Label>
                <Input id="surname" value={surname} onChange={(e) => setSurname(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="At least 6 characters"
              />
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">Where are you?</h1>
              <p className="text-sm text-muted-foreground">
                Helps us personalise vaccines and reminders. All optional.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="age">Your age</Label>
              <Input id="age" type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Home address</Label>
              <Input id="address" value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input id="district" value={district} onChange={(e) => setDistrict(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger id="state">
                  <SelectValue placeholder="Select a state" />
                </SelectTrigger>
                <SelectContent>
                  {INDIAN_STATES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">Almost done</h1>
              <p className="text-sm text-muted-foreground">
                Aadhaar is optional and stored encrypted. Skip to finish.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="aadhaar">Aadhaar number</Label>
              <Input
                id="aadhaar"
                inputMode="numeric"
                maxLength={12}
                placeholder="1234 5678 9012"
                value={aadhaar}
                onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ""))}
              />
              <p className="text-xs text-muted-foreground">
                Used only to link with government health records.
              </p>
            </div>
          </section>
        )}

        <div className="flex items-center justify-between gap-3 pt-4">
          {step > 1 ? (
            <Button type="button" variant="ghost" onClick={prev} disabled={submitting}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <span />
          )}

          {step < TOTAL_STEPS ? (
            <Button type="button" onClick={next} size="lg">
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={submitting} size="lg">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
            </Button>
          )}
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
