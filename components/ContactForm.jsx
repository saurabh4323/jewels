"use client";

import { useState } from "react";
import { api, useStore } from "@/components/StoreProvider";

export default function ContactForm() {
  const { user } = useStore();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", phone: "", message: "" });
  const [status, setStatus] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/contact", { method: "POST", body: form });
      setStatus({ ok: r.message });
      setForm({ ...form, message: "" });
    } catch (err) {
      setStatus({ err: err.message });
    }
  };

  return (
    <form className="card mt-24" onSubmit={submit}>
      {status.ok && <div className="ok-box" role="status">{status.ok}</div>}
      {status.err && <div className="error-box" role="alert">{status.err}</div>}
      <div className="form-grid">
        <div className="field"><label className="label" htmlFor="cn">Name</label><input id="cn" className="input" required maxLength={80} value={form.name} onChange={set("name")} /></div>
        <div className="field"><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" className="input" required value={form.email} onChange={set("email")} /></div>
        <div className="field"><label className="label" htmlFor="cph">Phone (optional)</label><input id="cph" className="input" maxLength={15} value={form.phone} onChange={set("phone")} /></div>
      </div>
      <div className="field"><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="textarea" rows={5} required maxLength={2000} value={form.message} onChange={set("message")} /></div>
      <button className="btn">Send Message</button>
    </form>
  );
}
