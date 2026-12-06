"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Field } from "@/components/admin/Fields";
import { RESOURCES } from "@/lib/adminConfig";
import { img, inr } from "@/lib/format";
import { StatusPill } from "@/components/StatusPill";
import { ChevronR, ExternalI, TrashI } from "@/components/admin/AdminIcons";

function OrderInfo({ item }) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="row between wrap">
        <div className="row"><h3>Order #{item.number}</h3><StatusPill status={item.status} /></div>
        <div className="row"><span className="muted small">{new Date(item.createdAt).toLocaleString("en-IN")}</span><span className="pill grey">Payment: {item.paymentStatus}</span></div>
      </div>
      <p className="small">
        <b>Customer:</b> {item.user?.name} ({item.user?.email})<br />
        <b>Ship to:</b> {item.address?.name}, {item.address?.phone}, {item.address?.line1}{item.address?.line2 ? `, ${item.address.line2}` : ""}, {item.address?.city}, {item.address?.state} – {item.address?.pincode}<br />
        <b>Slot:</b> {item.deliverySlot}
      </p>
      <div className="table-wrap mt-16"><table className="table soft">
        <thead><tr><th /><th>Item</th><th>Qty</th><th>Price</th></tr></thead>
        <tbody>
          {item.items.map((i, k) => (
            <tr key={k}>
              <td><img className="thumb" src={img(i.image, 100)} alt="" /></td>
              <td>{i.title}{i.variant !== "Default" ? ` · ${i.variant}` : ""}{i.personalization && <div className="small muted">Personalisation: {i.personalization}</div>}{i.message && <div className="small muted">Message: {i.message}</div>}</td>
              <td>{i.qty}</td>
              <td>{inr(i.price * i.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <p className="small" style={{ textAlign: "right" }}>
        Subtotal {inr(item.subtotal)} · Discount {inr(item.discount)}{item.coupon ? ` (${item.coupon})` : ""} · Delivery {inr(item.shipping)} · <b>Total {inr(item.total)}</b>
      </p>
      <div className="small muted">History: {item.history.map((h) => `${h.status} (${new Date(h.at).toLocaleString("en-IN")})`).join(" → ")}</div>
    </div>
  );
}

export default function ResourceEdit() {
  const { resource, id } = useParams();
  const router = useRouter();
  const cfg = RESOURCES[resource];
  const isNew = id === "new";
  const [item, setItem] = useState(null);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!cfg) return;
    if (isNew) {
      const init = {};
      for (const f of cfg.fields) if (f.default !== undefined) init[f.name] = f.default;
      if (resource === "products") init.variants = [{ title: "Default", price: 0, compareAtPrice: null, available: true }];
      setForm(init);
      return;
    }
    fetch(`/api/admin/${resource}/${id}`).then(async (r) => {
      const d = await r.json();
      if (!r.ok) return setErr(d.error);
      setItem(d.item);
      const f = {};
      for (const field of cfg.fields) f[field.name] = d.item[field.name];
      setForm(f);
    });
  }, [resource, id, isNew, cfg]);

  if (!cfg || (isNew && cfg.noCreate)) notFound();

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    const r = await fetch(isNew ? `/api/admin/${resource}` : `/api/admin/${resource}/${id}`, {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error);
    if (isNew) router.push(`/admin/${resource}/${d.item._id}`);
    else {
      setItem(d.item);
      setMsg("Saved successfully.");
    }
  };

  const remove = async () => {
    if (!confirm(`Delete this ${cfg.singular.toLowerCase()}? This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/${resource}/${id}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    router.push(`/admin/${resource}`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs"><Link href="/admin">Dashboard</Link><ChevronR width={14} height={14} /><Link href={`/admin/${resource}`}>{cfg.label}</Link><ChevronR width={14} height={14} /><span>{isNew ? "New" : "Edit"}</span></div>
          <h1>{isNew ? `New ${cfg.singular.toLowerCase()}` : item?.title || item?.name || (item?.number ? `Order #${item.number}` : `Edit ${cfg.singular.toLowerCase()}`)}</h1>
        </div>
        <div className="row">
          {resource === "products" && item && <Link className="btn btn-ghost btn-sm" href={`/product/${item.slug}`} target="_blank"><ExternalI width={16} height={16} />View on store</Link>}
          {resource === "collections" && item && <Link className="btn btn-ghost btn-sm" href={`/collections/${item.slug}`} target="_blank"><ExternalI width={16} height={16} />View on store</Link>}
          {resource === "pages" && item && <Link className="btn btn-ghost btn-sm" href={`/pages/${item.slug}`} target="_blank"><ExternalI width={16} height={16} />View on store</Link>}
        </div>
      </div>
      {resource === "contacts" && item && (
        <div className="card mt-16 msg-card"><b>{item.name}</b> · {item.email} {item.phone && `· ${item.phone}`}<p style={{ whiteSpace: "pre-line" }}>{item.message}</p><span className="small muted">{new Date(item.createdAt).toLocaleString("en-IN")}</span></div>
      )}
      {resource === "users" && item && <p className="muted">{item.email} · joined {new Date(item.createdAt).toLocaleDateString("en-IN")} · {item.addresses?.length || 0} saved addresses</p>}
      {err && <div className="error-box mt-16" role="alert">{err}</div>}
      {msg && <div className="ok-box mt-16" role="status">{msg}</div>}
      {resource === "orders" && item && <div className="mt-16"><OrderInfo item={item} /></div>}
      {!form ? <p className="muted">Loading…</p> : (
        <form className="card edit-form mt-16" onSubmit={save}>
          {cfg.fields.map((f) => <Field key={f.name} field={f} value={form[f.name]} onChange={(v) => setForm((s) => ({ ...s, [f.name]: v }))} />)}
          <div className="save-bar">
            <button className="btn" disabled={busy}>{busy ? "Saving…" : isNew ? `Create ${cfg.singular.toLowerCase()}` : "Save changes"}</button>
            <Link className="btn btn-ghost" href={`/admin/${resource}`}>Cancel</Link>
            {!isNew && <button type="button" className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={remove}><TrashI width={16} height={16} />Delete</button>}
          </div>
        </form>
      )}
    </>
  );
}
