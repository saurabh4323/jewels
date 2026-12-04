"use client";

import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { api, useStore } from "@/components/StoreProvider";

export default function AccountPage() {
  const { user, refresh, notify } = useStore();
  const [profile, setProfile] = useState({ name: "", phone: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [err, setErr] = useState("");

  useEffect(() => {
    if (user) setProfile({ name: user.name, phone: user.phone || "" });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/account", { method: "PATCH", body: profile });
      await refresh();
      notify("Profile updated");
    } catch (e2) {
      setErr(e2.message);
    }
  };
  const savePw = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await api("/api/account", { method: "PATCH", body: pw });
      setPw({ currentPassword: "", newPassword: "" });
      notify("Password changed");
    } catch (e2) {
      setErr(e2.message);
    }
  };

  return (
    <AccountShell title="My Profile">
      {err && <div className="error-box" role="alert">{err}</div>}
      <form className="card" onSubmit={saveProfile}>
        <h3 style={{ marginBottom: 12 }}>Personal details</h3>
        <div className="form-grid">
          <div className="field"><label className="label" htmlFor="pn">Full name</label><input id="pn" className="input" value={profile.name} maxLength={80} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
          <div className="field"><label className="label" htmlFor="pp">Mobile number</label><input id="pp" className="input" inputMode="numeric" maxLength={10} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value.replace(/\D/g, "") })} /></div>
          <div className="field"><label className="label" htmlFor="pe">Email</label><input id="pe" className="input" value={user?.email || ""} disabled /></div>
        </div>
        <button className="btn">Save Changes</button>
      </form>
      <form className="card mt-16" onSubmit={savePw}>
        <h3 style={{ marginBottom: 12 }}>Change password</h3>
        <div className="form-grid">
          <div className="field"><label className="label" htmlFor="cp">Current password</label><input id="cp" type="password" className="input" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></div>
          <div className="field"><label className="label" htmlFor="np">New password</label><input id="np" type="password" className="input" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></div>
        </div>
        <button className="btn btn-outline">Update Password</button>
      </form>
    </AccountShell>
  );
}
