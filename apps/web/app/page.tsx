import Link from "next/link";

const page: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "var(--font-geist-sans)",
  padding: 40,
};
const heading: React.CSSProperties = { fontSize: 32, marginBottom: 8 };
const sub: React.CSSProperties = { color: "#666", marginBottom: 36, fontSize: 15 };
const grid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 16,
  width: "100%",
  maxWidth: 480,
};
const card: React.CSSProperties = {
  padding: "20px 24px",
  borderRadius: 10,
  border: "1px solid #ddd",
  textAlign: "center",
  fontSize: 16,
  fontWeight: 500,
  color: "var(--foreground)",
  transition: "border-color 0.15s, background 0.15s",
};

export default function Home() {
  const links = [
    { href: "/register", label: "Register", desc: "Create a new account" },
    { href: "/login", label: "Login", desc: "Sign in to your account" },
    { href: "/dashboard", label: "Dashboard", desc: "View babies & profile" },
    { href: "/add-baby", label: "Add Baby", desc: "Register a new baby" },
    { href: "/add-mother", label: "Mother Profile", desc: "Add health profile" },
  ];

  return (
    <div style={page}>
      <h1 style={heading}>SnehoAyu</h1>
      <p style={sub}>Mother &amp; Baby Care Platform — Test UI</p>
      <div style={grid}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} style={card}>
            <div>{l.label}</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>{l.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
