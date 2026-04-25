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

export default function AddMotherPage() {
  useRequireAuth();
  const router = useRouter();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [status, setStatus] = useState("PREGNANT");
  const [expectedDueDate, setExpectedDueDate] = useState("");
  const [currentWeek, setCurrentWeek] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryType, setDeliveryType] = useState("NORMAL");
  const [isBreastfeeding, setIsBreastfeeding] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body: Record<string, unknown> = { status };

      if (status === "PREGNANT") {
        if (expectedDueDate) body.expectedDueDate = expectedDueDate;
        if (currentWeek) body.currentWeek = parseInt(currentWeek, 10);
      }
      if (status === "POSTPARTUM") {
        if (deliveryDate) body.deliveryDate = deliveryDate;
        body.deliveryType = deliveryType;
        body.isBreastfeeding = isBreastfeeding;
      }

      const res = await apiFetch("/mother", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!res.success) {
        setError(res.error ?? "Failed to save mother profile");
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
        <h1 style={{ marginBottom: 20, fontSize: 22 }}>Mother Health Profile</h1>

        {error && (
          <p style={{ color: "red", marginBottom: 12, fontSize: 14 }}>{error}</p>
        )}

        <label>Status</label>
        <select style={fieldStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="PREGNANT">PREGNANT</option>
          <option value="POSTPARTUM">POSTPARTUM</option>
          <option value="NA">NA</option>
        </select>

        {status === "PREGNANT" && (
          <>
            <label>Expected Due Date</label>
            <input
              style={fieldStyle}
              type="date"
              value={expectedDueDate}
              onChange={(e) => setExpectedDueDate(e.target.value)}
            />

            <label>Current Week</label>
            <input
              style={fieldStyle}
              type="number"
              min={1}
              max={45}
              value={currentWeek}
              onChange={(e) => setCurrentWeek(e.target.value)}
            />
          </>
        )}

        {status === "POSTPARTUM" && (
          <>
            <label>Delivery Date</label>
            <input
              style={fieldStyle}
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
            />

            <label>Delivery Type</label>
            <select
              style={fieldStyle}
              value={deliveryType}
              onChange={(e) => setDeliveryType(e.target.value)}
            >
              <option value="NORMAL">NORMAL</option>
              <option value="CSECTION">CSECTION</option>
            </select>

            <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <input
                type="checkbox"
                checked={isBreastfeeding}
                onChange={(e) => setIsBreastfeeding(e.target.checked)}
              />
              Currently Breastfeeding
            </label>
          </>
        )}

        <button type="submit" style={btnStyle} disabled={loading}>
          {loading ? "Saving…" : "Save Mother Profile"}
        </button>

        <p style={{ marginTop: 12, fontSize: 13, textAlign: "center" }}>
          <a href="/dashboard" style={{ color: "#0070f3" }}>← Back to Dashboard</a>
        </p>
      </form>
    </div>
  );
}
