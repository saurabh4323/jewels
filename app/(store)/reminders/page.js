"use client";

import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { api, useStore } from "@/components/StoreProvider";

function daysUntil(date) {
  // Next occurrence of this month/day (reminders repeat every year).
  const [, m, d] = date.split("-").map(Number);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < now) next = new Date(now.getFullYear() + 1, m - 1, d);
  return Math.round((next - now) / 86400000);
}

export default function RemindersPage() {
  const { notify } = useStore();
  const [data, setData] = useState({ reminders: null, occasions: [] });
  const [form, setForm] = useState({ name: "", occasion: "Birthday", date: "", note: "" });
  const [err, setErr] = useState("");

  const load = () => api("/api/reminders").then(setData);
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/reminders", { method: "POST", body: form });
      setForm({ name: "", occasion: "Birthday", date: "", note: "" });
      notify("Reminder added");
      load();
    } catch (e2) {
      setErr(e2.message);
    }
  };
  const remove = async (id) => {
    await api(`/api/reminders?id=${id}`, { method: "DELETE" });
    notify("Reminder deleted");
    load();
  };

  const sorted = [...(data.reminders || [])].sort((a, b) => daysUntil(a.date) - daysUntil(b.date));
  return (
    <AccountShell title="My Reminders">
      <form className="card" onSubmit={add}>
        <h3 style={{ marginBottom: 12 }}>Never miss a special day</h3>
        {err && <div className="error-box" role="alert">{err}</div>}
        <div className="form-grid">
          <div className="field"><label className="label" htmlFor="rn">Name</label><input id="rn" className="input" maxLength={80} placeholder="e.g. Mom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="ro">Occasion</label>
            <select id="ro" className="select" value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value })}>
              {data.occasions.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div className="field"><label className="label" htmlFor="rd">Date</label><input id="rd" type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="rnote">Note (optional)</label><input id="rnote" className="input" maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
        </div>
        <button className="btn">Add Reminder</button>
      </form>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        {data.reminders === null && <p className="muted">Loading…</p>}
        {data.reminders?.length === 0 && <p className="muted">No reminders yet.</p>}
        {sorted.map((r) => {
          const d = daysUntil(r.date);
          return (
            <div key={r._id} className="card row between">
              <div>
                <b>{r.name}</b> · {r.occasion}
                <div className="small muted">{new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}{r.note ? ` · ${r.note}` : ""}</div>
              </div>
              <div className="row">
                <span className={`pill ${d <= 7 ? "red" : ""}`}>{d === 0 ? "Today!" : `in ${d} day${d === 1 ? "" : "s"}`}</span>
                <button className="btn btn-danger btn-sm" onClick={() => remove(r._id)}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </AccountShell>
  );
}
