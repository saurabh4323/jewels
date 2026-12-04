"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, useStore } from "@/components/StoreProvider";

export default function AuthForm({ mode, admin = false }) {
  const router = useRouter();
  const sp = useSearchParams();
  const store = useStore();
  const next = sp.get("next") || (admin ? "/admin" : "/");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState(sp.get("denied") ? "Please log in with an admin account." : "");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api(`/api/auth/${mode}`, { method: "POST", body: { ...form, adminOnly: admin } });
      if (store) await store.refresh();
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const isRegister = mode === "register";
  return (
    <form className="card auth" onSubmit={submit}>
      <h1 style={{ fontSize: 24 }}>{admin ? "Admin Login" : isRegister ? "Create your account" : "Login"}</h1>
      <p className="muted small">{admin ? "Manage products, banners, offers and orders." : isRegister ? "Save addresses, track orders and keep a wishlist." : "Welcome back! Log in to continue."}</p>
      {error && <div className="error-box" role="alert">{error}</div>}
      {isRegister && (
        <>
          <div className="field"><label className="label" htmlFor="name">Full name</label><input id="name" className="input" required maxLength={80} value={form.name} onChange={set("name")} autoComplete="name" /></div>
          <div className="field"><label className="label" htmlFor="phone">Mobile number (optional)</label><input id="phone" className="input" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} autoComplete="tel" /></div>
        </>
      )}
      <div className="field"><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" required value={form.email} onChange={set("email")} autoComplete="email" /></div>
      <div className="field">
        <label className="label" htmlFor="password">Password</label>
        <input id="password" type="password" className="input" required minLength={isRegister ? 8 : 1} value={form.password} onChange={set("password")} autoComplete={isRegister ? "new-password" : "current-password"} />
        {isRegister && <div className="help">At least 8 characters.</div>}
      </div>
      <button className="btn btn-block" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create Account" : "Login"}</button>
      {!admin && (
        <p className="small" style={{ textAlign: "center", marginBottom: 0 }}>
          {isRegister ? (
            <>Already have an account? <Link className="link" href={`/login?next=${encodeURIComponent(safeNext)}`}>Login</Link></>
          ) : (
            <>New here? <Link className="link" href={`/register?next=${encodeURIComponent(safeNext)}`}>Create an account</Link></>
          )}
        </p>
      )}
    </form>
  );
}
