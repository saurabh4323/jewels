"use client";

import { useEffect, useState } from "react";
import { Field } from "@/components/admin/Fields";
import { SETTINGS_FIELDS } from "@/lib/adminConfig";

export default function SettingsPage() {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => {
      const f = {};
      for (const field of SETTINGS_FIELDS) f[field.name] = d.item?.[field.name];
      setForm(f);
    });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const r = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    setMsg("Settings saved. Reload the store to see changes.");
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Store name, announcement bar, delivery fees, contact details and testimonials.</p>
        </div>
      </div>
      {msg && <div className="ok-box" role="status">{msg}</div>}
      {err && <div className="error-box" role="alert">{err}</div>}
      {!form ? <p className="muted">Loading…</p> : (
        <form className="card edit-form" onSubmit={save}>
          {SETTINGS_FIELDS.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(v) => setForm((s) => ({ ...s, [f.name]: v }))} />)}
          <div className="save-bar"><button className="btn">Save settings</button></div>
        </form>
      )}
    </>
  );
}
