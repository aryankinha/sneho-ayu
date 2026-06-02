"use client";

import Link from "next/link";
import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Heart, Phone, Delete } from "lucide-react";
import { toast } from "sonner";
import { useAuth, AUTH_MODE } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
      {/* Hidden real input */}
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

      {/* Visual dots */}
      <div
        className="flex items-center justify-center gap-4 cursor-pointer"
        onClick={() => inputRef.current?.focus()}
      >
        {Array.from({ length }, (_, i) => (
          <div
            key={i}
            className={`
              h-14 w-14 rounded-2xl border-2 flex items-center justify-center transition-all duration-200
              ${
                i < value.length
                  ? "border-primary bg-primary-50 shadow-sm"
                  : i === value.length
                    ? "border-primary/60 bg-white shadow-sm scale-105"
                    : "border-border bg-muted/50"
              }
            `}
          >
            {i < value.length && (
              <div className="h-3 w-3 rounded-full bg-primary animate-in zoom-in-50 duration-150" />
            )}
          </div>
        ))}
      </div>

      {/* Numeric keypad */}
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

// ─── OTP Login (phone + PIN) ──────────────────────────────

function OtpLoginForm() {
  const router = useRouter();
  const { loginWithPin } = useAuth();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (currentPin: string) => {
      if (!phone || currentPin.length !== 4) return;
      setSubmitting(true);
      try {
        await loginWithPin(phone, currentPin);
        toast.success("Welcome back!");
        router.replace("/dashboard");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Login failed");
        setPin("");
      } finally {
        setSubmitting(false);
      }
    },
    [phone, loginWithPin, router],
  );

  // Auto-submit when PIN is 4 digits
  useEffect(() => {
    if (pin.length === 4) {
      handleSubmit(pin);
    }
  }, [pin, handleSubmit]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="phone-login">Phone number</Label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="phone-login"
            type="tel"
            placeholder="Enter your phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            className="pl-10"
            maxLength={10}
            inputMode="numeric"
          />
        </div>
      </div>

      {phone.length >= 10 && (
        <div className="space-y-3 animate-in slide-in-from-bottom-2 duration-300">
          <Label className="text-center block">Enter your 4-digit PIN</Label>
          <PinInput value={pin} onChange={setPin} disabled={submitting} />
        </div>
      )}

      {submitting && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Signing in…
        </div>
      )}

      <div className="text-center">
        <Link
          href="/register"
          className="text-sm text-primary hover:underline font-medium"
        >
          Forgot PIN?
        </Link>
      </div>
    </div>
  );
}

// ─── Password Login (email + password) ────────────────────

function PasswordLoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      router.replace("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>
    </form>
  );
}

// ─── Main Page ────────────────────────────────────────────

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Illustration side (desktop only) */}
      <aside className="hidden bg-linear-to-br from-primary-50 via-primary-100 to-secondary-50 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Heart className="h-5 w-5" fill="currentColor" />
          </div>
          <span className="text-lg font-semibold">SnehoAyu</span>
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight text-foreground">
            Caring together,<br />every step.
          </h2>
          <p className="max-w-md text-muted-foreground">
            Track feeding, growth and milestones for your little one — designed for
            mothers and caregivers of preterm and at-risk newborns across India.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} SnehoAyu
        </p>
      </aside>

      {/* Form side */}
      <section className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm space-y-8">
          <div className="lg:hidden flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Heart className="h-4 w-4" fill="currentColor" />
            </div>
            <span className="text-base font-semibold">SnehoAyu</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to continue tracking your little one&rsquo;s journey.
            </p>
          </div>

          {AUTH_MODE === "otp" ? <OtpLoginForm /> : <PasswordLoginForm />}

          <p className="text-center text-sm text-muted-foreground">
            New to SnehoAyu?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
