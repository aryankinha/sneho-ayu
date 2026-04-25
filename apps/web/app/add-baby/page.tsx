"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "../lib/useRequireAuth";
import { apiFetch } from "../lib/api";

const container: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "var(--font-geist-sans)",
};
const card: React.CSSProperties = {
  width: 440,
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

export default function AddBabyPage() {
  useRequireAuth();
  const router = useRouter();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [gender, setGender] = useState("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [birthWeight, setBirthWeight] = useState("");
  const [birthLength, setBirthLength] = useState("");
  const [gestationalAge, setGestationalAge] = useState("");
  const [birthCondition, setBirthCondition] = useState("NORMAL");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name,
        gender,
        dateOfBirth,
        birthCondition,
      };
      if (birthWeight) body.birthWeight = parseFloat(birthWeight);
      if (birthLength) body.birthLength = parseFloat(birthLength);
      if (gestationalAge) body.gestationalAge = parseInt(gestationalAge, 10);

      const res = await apiFetch("/baby", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!res.success) {
        setError(res.error ?? "Failed to add baby");
        return;
      }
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
        <h1 style={{ marginBottom: 20, fontSize: 22 }}>Add Baby</h1>

        {error && (
          <p style={{ color: "red", marginBottom: 12, fontSize: 14 }}>{error}</p>
        )}

        <label>Name</label>
        <input style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Gender</label>
        <select style={fieldStyle} value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="MALE">MALE</option>
          <option value="FEMALE">FEMALE</option>
          <option value="OTHER">OTHER</option>
        </select>

        <label>Date of Birth</label>
        <input style={fieldStyle} type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} required />

        <label>Birth Weight (kg)</label>
        <input style={fieldStyle} type="number" step="0.01" value={birthWeight} onChange={(e) => setBirthWeight(e.target.value)} />

        <label>Birth Length (cm)</label>
        <input style={fieldStyle} type="number" step="0.1" value={birthLength} onChange={(e) => setBirthLength(e.target.value)} />

        <label>Gestational Age (weeks)</label>
        <input style={fieldStyle} type="number" value={gestationalAge} onChange={(e) => setGestationalAge(e.target.value)} />

        <label>Birth Condition</label>
        <select style={fieldStyle} value={birthCondition} onChange={(e) => setBirthCondition(e.target.value)}>
          <option value="NORMAL">NORMAL</option>
          <option value="PRETERM">PRETERM</option>
          <option value="LOW_WEIGHT">LOW_WEIGHT</option>
          <option value="NICU">NICU</option>
        </select>

        <button type="submit" style={btnStyle} disabled={loading}>
          {loading ? "Saving…" : "Add Baby"}
        </button>

        <p style={{ marginTop: 12, fontSize: 13, textAlign: "center" }}>
          <a href="/dashboard" style={{ color: "#0070f3" }}>← Back to Dashboard</a>
        </p>
      </form>
    </div>
  );
}
