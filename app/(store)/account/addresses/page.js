"use client";

import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { AddressForm, emptyAddress } from "@/components/AddressForm";
import { api, useStore } from "@/components/StoreProvider";

export default function AddressesPage() {
  const { notify } = useStore();
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null); // null | address object (with or without _id)
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/account/addresses").then((d) => setList(d.addresses)).catch((e) => setErr(e.message));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const d = await api("/api/account/addresses", { method: editing._id ? "PUT" : "POST", body: editing });
      setList(d.addresses);
      setEditing(null);
      notify("Address saved");
    } catch (e2) {
      setErr(e2.message);
    }
  };
  const remove = async (id) => {
    if (!confirm("Delete this address?")) return;
    const d = await api(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    setList(d.addresses);
    notify("Address deleted");
  };
  const makeDefault = async (a) => {
    const d = await api("/api/account/addresses", { method: "PUT", body: { ...a, isDefault: true } });
    setList(d.addresses);
  };

  return (
    <AccountShell title="Saved Addresses">
      {err && <div className="error-box" role="alert">{err}</div>}
      {editing ? (
        <form className="card" onSubmit={save}>
          <h3 style={{ marginBottom: 12 }}>{editing._id ? "Edit address" : "Add a new address"}</h3>
          <AddressForm value={editing} onChange={setEditing} />
          <label className="check"><input type="checkbox" checked={!!editing.isDefault} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} /> Make this my default address</label>
          <div className="row mt-16"><button className="btn">Save Address</button><button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      ) : (
        <button className="btn" onClick={() => setEditing({ ...emptyAddress })}>+ Add New Address</button>
      )}
      <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
        {list === null && <p className="muted">Loading…</p>}
        {list?.length === 0 && <p className="muted">You have no saved addresses yet.</p>}
        {list?.map((a) => (
          <div key={a._id} className="card row between" style={{ alignItems: "flex-start" }}>
            <div className="small">
              <b>{a.name}</b> · {a.phone} {a.isDefault && <span className="pill">Default</span>}<br />
              {a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.state} – {a.pincode}
            </div>
            <div className="row">
              {!a.isDefault && <button className="btn btn-ghost btn-sm" onClick={() => makeDefault(a)}>Set default</button>}
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ ...a })}>Edit</button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(a._id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </AccountShell>
  );
}
