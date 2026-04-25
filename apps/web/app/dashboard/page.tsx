"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "../lib/useRequireAuth";
import { apiFetch } from "../lib/api";

interface Baby {
  id: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  birthCondition: string;
  gestationalAge: number | null;
  birthWeight: number | null;
}

const container: React.CSSProperties = {
  minHeight: "100vh",
  padding: "40px 20px",
  fontFamily: "var(--font-geist-sans)",
  maxWidth: 700,
  margin: "0 auto",
};
const btnStyle: React.CSSProperties = {
  padding: "10px 20px",
  borderRadius: 6,
  border: "none",
  background: "#0070f3",
  color: "#fff",
  fontSize: 14,
  cursor: "pointer",
  marginRight: 10,
  marginBottom: 10,
};
const logoutBtn: React.CSSProperties = {
  ...btnStyle,
  background: "#e00",
};
const babyCard: React.CSSProperties = {
  padding: 16,
  border: "1px solid #ddd",
  borderRadius: 8,
  marginBottom: 12,
};

export default function DashboardPage() {
  useRequireAuth();
  const router = useRouter();

  const [parentName, setParentName] = useState("");
  const [babies, setBabies] = useState<Baby[]>([]);
  const [loadingBabies, setLoadingBabies] = useState(true);

  const fetchBabies = useCallback(async () => {
    setLoadingBabies(true);
    const res = await apiFetch<Baby[]>("/baby");
    if (res.success && res.data) setBabies(res.data);
    setLoadingBabies(false);
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem("parent");
    if (raw) {
      try {
        const p = JSON.parse(raw) as { name: string };
        setParentName(p.name);
      } catch { /* ignore */ }
    }
    fetchBabies();
  }, [fetchBabies]);

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" });
    localStorage.removeItem("accessToken");
    localStorage.removeItem("parent");
    router.replace("/login");
  }

  return (
    <div style={container}>
      <h1 style={{ marginBottom: 8 }}>Welcome{parentName ? ` ${parentName}` : ""}</h1>
      <p style={{ color: "#666", marginBottom: 24, fontSize: 14 }}>SnehoAyu Dashboard</p>

      <div style={{ marginBottom: 24 }}>
        <button style={btnStyle} onClick={() => router.push("/add-baby")}>
          Add Baby
        </button>
        <button style={btnStyle} onClick={() => router.push("/add-mother")}>
          Add Mother Profile
        </button>
        <button style={logoutBtn} onClick={handleLogout}>
          Logout
        </button>
      </div>

      <h2 style={{ marginBottom: 12 }}>Your Babies</h2>

      {loadingBabies && <p style={{ color: "#666" }}>Loading…</p>}

      {!loadingBabies && babies.length === 0 && (
        <p style={{ color: "#666" }}>No babies registered yet.</p>
      )}

      {babies.map((b) => (
        <div key={b.id} style={babyCard}>
          <strong>{b.name}</strong>{" "}
          <span style={{ color: "#666", fontSize: 13 }}>({b.gender})</span>
          <div style={{ fontSize: 13, marginTop: 4, color: "#444" }}>
            DOB: {new Date(b.dateOfBirth).toLocaleDateString()} &middot; Condition:{" "}
            {b.birthCondition}
            {b.birthWeight != null && <> &middot; Weight: {b.birthWeight}kg</>}
            {b.gestationalAge != null && <> &middot; Gestational Age: {b.gestationalAge}w</>}
          </div>
        </div>
      ))}
    </div>
  );
}
