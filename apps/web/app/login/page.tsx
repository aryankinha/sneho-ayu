"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../lib/api";

interface LoginData {
  accessToken: string;
  parent: { id: string; name: string; email: string; relation: string };
}

const container: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "var(--font-geist-sans)",
};
const card: React.CSSProperties = {
  width: 400,
  padding: 32,
  borderRadius: 12,
  border: "1px solid #ddd",
  background: "var(--background)",
};
const fieldStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  marginTop: 4,
  marginBottom: 12,
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 14,
};
const btnStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 0",
  borderRadius: 6,
  border: "none",
  background: "#0070f3",
  color: "#fff",
  fontSize: 15,
  cursor: "pointer",
  marginTop: 8,
};

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<LoginData>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.success) {
        setError(res.error ?? "Login failed");
        return;
      }
      localStorage.setItem("accessToken", res.data!.accessToken);
      localStorage.setItem("parent", JSON.stringify(res.data!.parent));
      router.push("/dashboard");
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={container}>
      <form onSubmit={handleSubmit} style={card}>
        <h1 style={{ marginBottom: 20, fontSize: 22 }}>Login — SnehoAyu</h1>

        {error && (
          <p style={{ color: "red", marginBottom: 12, fontSize: 14 }}>{error}</p>
        )}

        <label>Email</label>
        <input style={fieldStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Password</label>
        <input style={fieldStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <button type="submit" style={btnStyle} disabled={loading}>
          {loading ? "Logging in…" : "Login"}
        </button>

        <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
          Don&apos;t have an account?{" "}
          <a href="/register" style={{ color: "#0070f3" }}>Register</a>
        </p>
      </form>
    </div>
  );
}
