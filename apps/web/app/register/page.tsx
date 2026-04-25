"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../lib/api";

interface RegisterData {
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

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("MOTHER");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<RegisterData>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, surname, email, password, phone, relation }),
      });
      if (!res.success) {
        setError(res.error ?? "Registration failed");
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
        <h1 style={{ marginBottom: 20, fontSize: 22 }}>Register — SnehoAyu</h1>

        {error && (
          <p style={{ color: "red", marginBottom: 12, fontSize: 14 }}>{error}</p>
        )}

        <label>Name</label>
        <input style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Surname</label>
        <input style={fieldStyle} value={surname} onChange={(e) => setSurname(e.target.value)} required />

        <label>Email</label>
        <input style={fieldStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Password</label>
        <input style={fieldStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <label>Phone</label>
        <input style={fieldStyle} value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+919999999999" />

        <label>Relation</label>
        <select style={fieldStyle} value={relation} onChange={(e) => setRelation(e.target.value)}>
          <option value="MOTHER">MOTHER</option>
          <option value="FATHER">FATHER</option>
          <option value="GUARDIAN">GUARDIAN</option>
        </select>

        <button type="submit" style={btnStyle} disabled={loading}>
          {loading ? "Registering…" : "Register"}
        </button>

        <p style={{ marginTop: 16, fontSize: 13, textAlign: "center" }}>
          Already have an account?{" "}
          <a href="/login" style={{ color: "#0070f3" }}>Login</a>
        </p>
      </form>
    </div>
  );
}
