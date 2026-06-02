"use client";

import Link from "next/link";
import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Loader2,
  Phone,
  Delete,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, AUTH_MODE, type RegisterPayload } from "@/lib/auth";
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

// ─── OTP Input Component ──────────────────────────────────

function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function handleChange(idx: number, val: string) {
    const digit = val.replace(/\D/g, "").slice(-1);
    const arr = value.split("");
    arr[idx] = digit;
    const newVal = arr.join("").slice(0, length);
    onChange(newVal);
    if (digit && idx < length - 1) {
      refs.current[idx + 1]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !value[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
      const arr = value.split("");
      arr[idx - 1] = "";
      onChange(arr.join(""));
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    refs.current[focusIdx]?.focus();
  }

  return (
    <div className="flex items-center justify-center gap-2.5">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          className={cn(
            "h-14 w-12 rounded-xl border-2 text-center text-xl font-bold transition-all duration-200 outline-none",
            "bg-white text-foreground",
            value[i]
              ? "border-primary shadow-sm"
              : "border-border focus:border-primary/60 focus:shadow-sm",
            disabled && "opacity-50 cursor-not-allowed",
          )}
          autoFocus={i === 0}
        />
      ))}
    </div>
  );
}

// ─── PIN Input Component ──────────────────────────────────

function PinInput({
  value,
  onChange,
  length = 4,
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        maxLength={length}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
        className="sr-only"
        autoFocus
        disabled={disabled}
        autoComplete="off"
      />

      <div
        className="flex items-center justify-center gap-4 cursor-pointer"
        onClick={() => inputRef.current?.focus()}
      >
        {Array.from({ length }, (_, i) => (
          <div
            key={i}
            className={cn(
              "h-14 w-14 rounded-2xl border-2 flex items-center justify-center transition-all duration-200",
              i < value.length
                ? "border-primary bg-primary-50 shadow-sm"
                : i === value.length
                  ? "border-primary/60 bg-white shadow-sm scale-105"
                  : "border-border bg-muted/50",
            )}
          >
            {i < value.length && (
              <div className="h-3 w-3 rounded-full bg-primary animate-in zoom-in-50 duration-150" />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto pt-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            disabled={disabled || value.length >= length}
            onClick={() => {
              if (value.length < length) onChange(value + n);
            }}
            className="h-14 rounded-xl text-lg font-semibold text-foreground bg-muted/60 hover:bg-muted active:scale-95 transition-all duration-150 disabled:opacity-40"
          >
            {n}
          </button>
        ))}
        <div />
        <button
          type="button"
          disabled={disabled || value.length >= length}
          onClick={() => {
            if (value.length < length) onChange(value + "0");
          }}
          className="h-14 rounded-xl text-lg font-semibold text-foreground bg-muted/60 hover:bg-muted active:scale-95 transition-all duration-150 disabled:opacity-40"
        >
          0
        </button>
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={() => onChange(value.slice(0, -1))}
          className="h-14 rounded-xl text-muted-foreground hover:bg-muted active:scale-95 transition-all duration-150 disabled:opacity-40 flex items-center justify-center"
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// ─── Countdown Hook ─────────────────────────────────────

function useCountdown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    if (remaining <= 0) {
      setIsRunning(false);
      return;
    }
    const timer = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining, isRunning]);

  const start = useCallback(() => {
    setRemaining(seconds);
    setIsRunning(true);
  }, [seconds]);

  const formatTime = () => {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return { remaining, isRunning, start, formatTime };
}

// ─── OTP Registration Flow ────────────────────────────────

function OtpRegisterFlow() {
  const router = useRouter();
  const { sendOtp, verifyOtp, createPin } = useAuth();

  const [step, setStep] = useState(1); // 1=phone, 2=otp, 3=pin
  const TOTAL_STEPS = 3;

  // Step 1: phone + name
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [relation, setRelation] = useState<Relation>("MOTHER");

  // Step 2: OTP
  const [otp, setOtp] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const countdown = useCountdown(180); // 3 min

  // Step 3: PIN
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinStep, setPinStep] = useState<"create" | "confirm">("create");
  const [signupToken, setSignupToken] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const progress = (step / TOTAL_STEPS) * 100;

  // Step 1 → Step 2: send OTP
  async function handleSendOtp() {
    if (!phone || phone.length < 10 || !name) {
      toast.error("Enter your name and phone number.");
      return;
    }
    setOtpSending(true);
    try {
      const res = await sendOtp(phone);
      if (res.devOtp) {
        toast.info(`Dev OTP: ${res.devOtp}`, { duration: 10000 });
      } else {
        toast.success("OTP sent to your phone!");
      }
      countdown.start();
      setStep(2);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setOtpSending(false);
    }
  }

  // Step 2 → Step 3: verify OTP
  async function handleVerifyOtp() {
    if (otp.length !== 6) {
      toast.error("Enter the 6-digit OTP.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await verifyOtp(phone, otp);
      if (!res.data?.signupToken) throw new Error("Verification failed");
      setSignupToken(res.data.signupToken);
      toast.success("Phone verified!");
      setStep(3);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid OTP");
      setOtp("");
    } finally {
      setSubmitting(false);
    }
  }

  // Resend OTP
  async function handleResendOtp() {
    setOtp("");
    setOtpSending(true);
    try {
      const res = await sendOtp(phone);
      if (res.devOtp) {
        toast.info(`Dev OTP: ${res.devOtp}`, { duration: 10000 });
      } else {
        toast.success("New OTP sent!");
      }
      countdown.start();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend OTP");
    } finally {
      setOtpSending(false);
    }
  }

  // PIN creation
  useEffect(() => {
    if (pinStep === "create" && pin.length === 4) {
      setPinStep("confirm");
    }
  }, [pin, pinStep]);

  useEffect(() => {
    if (pinStep === "confirm" && confirmPin.length === 4) {
      if (confirmPin !== pin) {
        toast.error("PINs don't match. Try again.");
        setPin("");
        setConfirmPin("");
        setPinStep("create");
        return;
      }
      // Auto-submit
      handleCreateAccount(confirmPin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmPin, pinStep]);

  async function handleCreateAccount(finalPin: string) {
    setSubmitting(true);
    try {
      await createPin({
        signupToken,
        pin: finalPin,
        name,
        surname,
        relation,
      });
      toast.success("Account created!");
      router.replace("/add-baby");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
      setPin("");
      setConfirmPin("");
      setPinStep("create");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Step {step} of {TOTAL_STEPS}</span>
          <span>{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>

      {/* Step 1: Phone + Name */}
      {step === 1 && (
        <section className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
            <p className="text-sm text-muted-foreground">
              We&rsquo;ll verify your phone number with an OTP.
            </p>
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
            <Label htmlFor="phone-reg">Phone number *</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="phone-reg"
                type="tel"
                inputMode="numeric"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="pl-10"
                maxLength={10}
              />
            </div>
          </div>

          <Button
            onClick={handleSendOtp}
            className="w-full"
            size="lg"
            disabled={otpSending || !name || phone.length < 10}
          >
            {otpSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending OTP…
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </section>
      )}

      {/* Step 2: OTP Verification */}
      {step === 2 && (
        <section className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Verify your phone</h1>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit code sent to <span className="font-medium text-foreground">{phone}</span>
            </p>
          </div>

          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {countdown.isRunning ? (
                <>Resend in <span className="font-mono font-medium text-foreground">{countdown.formatTime()}</span></>
              ) : (
                "Didn't receive the code?"
              )}
            </span>
            {!countdown.isRunning && (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={otpSending}
                className="text-primary font-medium hover:underline disabled:opacity-50"
              >
                Resend
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button type="button" variant="ghost" onClick={() => { setStep(1); setOtp(""); }}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={handleVerifyOtp}
              className="flex-1"
              size="lg"
              disabled={submitting || otp.length !== 6}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying…
                </>
              ) : (
                "Verify OTP"
              )}
            </Button>
          </div>
        </section>
      )}

      {/* Step 3: Create PIN */}
      {step === 3 && (
        <section className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary-50">
              <CheckCircle2 className="h-6 w-6 text-secondary-500" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {pinStep === "create" ? "Create a PIN" : "Confirm your PIN"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {pinStep === "create"
                ? "Choose a 4-digit PIN to secure your account."
                : "Re-enter your PIN to confirm."}
            </p>
          </div>

          {pinStep === "create" ? (
            <PinInput
              key="create"
              value={pin}
              onChange={setPin}
              disabled={submitting}
            />
          ) : (
            <PinInput
              key="confirm"
              value={confirmPin}
              onChange={setConfirmPin}
              disabled={submitting}
            />
          )}

          {submitting && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating your account…
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// ─── Password Registration Flow (existing) ────────────────

function PasswordRegisterFlow() {
  const router = useRouter();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const TOTAL_STEPS = 3;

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
    <div className="space-y-8">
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
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md space-y-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Heart className="h-4 w-4" fill="currentColor" />
          </div>
          <span className="text-base font-semibold">SnehoAyu</span>
        </div>

        {AUTH_MODE === "otp" ? <OtpRegisterFlow /> : <PasswordRegisterFlow />}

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
