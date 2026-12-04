"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RESOURCES, fieldLabel } from "@/lib/adminConfig";
import { img, inr, minPrice } from "@/lib/format";

function get(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
}

function Cell({ col, item }) {
  if (col === "price") return inr(minPrice(item).price);
  if (col === "images") return <img className="thumb" src={img(item.images?.[0], 100)} alt="" />;
  if (col === "image") return item.image ? <img className="thumb" src={img(item.image, 100)} alt="" style={{ width: col === "image" ? 80 : 44 }} /> : "—";
  if (col === "total") return inr(item.total);
  if (col === "value") return item.discountType === "percent" ? `${item.value}%` : inr(item.value);
  if (col === "minOrder") return item.minOrder ? inr(item.minOrder) : "—";
  if (col === "createdAt") return new Date(item.createdAt).toLocaleDateString("en-IN");
  if (col === "rating") return "★".repeat(item.rating || 0);
  const v = get(item, col);
  if (typeof v === "boolean") return <span className={`pill ${v ? "green" : "grey"}`}>{v ? "Yes" : "No"}</span>;
  if (Array.isArray(v)) return <span className="small">{v.join(", ")}</span>;
  if (col === "status") return <span className={`pill ${v === "cancelled" ? "red" : v === "delivered" ? "green" : ""}`}>{v}</span>;
  const s = v == null || v === "" ? "—" : String(v);
  return s.length > 60 ? s.slice(0, 60) + "…" : s;
}

export default function ResourceList() {
  const { resource } = useParams();
  const cfg = RESOURCES[resource];
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!cfg) return;
    const r = await fetch(`/api/admin/${resource}?q=${encodeURIComponent(q)}&page=${page}&limit=25`);
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    setData(d);
  }, [resource, q, page, cfg]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  if (!cfg) notFound();

  const remove = async (item) => {
    if (!confirm(`Delete this ${cfg.singular.toLowerCase()}? This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/${resource}/${item._id}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) return alert(d.error);
    load();
  };
  const toggle = async (item, key) => {
    await fetch(`/api/admin/${resource}/${item._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: !item[key] }) });
    load();
  };
  const toggleKey = ["active", "approved", "resolved"].find((k) => cfg.columns.includes(k));

  return (
    <>
      <div className="row between wrap">
        <div><h1>{cfg.label}</h1><p className="muted" style={{ margin: 0 }}>{data ? `${data.total} total` : "Loading…"}</p></div>
        <div className="row">
          <input className="input" style={{ width: 260 }} placeholder={`Search ${cfg.label.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
          {!cfg.noCreate && <Link href={`/admin/${resource}/new`} className="btn">+ Add {cfg.singular}</Link>}
        </div>
      </div>
      {err && <div className="error-box mt-16">{err}</div>}
      <div className="card mt-16" style={{ padding: 0, overflowX: "auto" }}>
        <table className="table">
          <thead>
            <tr>{cfg.columns.map((c) => <th key={c}>{c === "images" || c === "image" ? "" : fieldLabel({ name: c.split(".").pop() })}</th>)}<th style={{ textAlign: "right" }}>Actions</th></tr>
          </thead>
          <tbody>
            {data?.items.map((item) => (
              <tr key={item._id}>
                {cfg.columns.map((c) => <td key={c}><Cell col={c} item={item} /></td>)}
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {toggleKey && <button className="btn btn-ghost btn-sm" onClick={() => toggle(item, toggleKey)}>{item[toggleKey] ? "Turn off" : "Turn on"}</button>}{" "}
                  {resource === "products" && <Link className="btn btn-ghost btn-sm" href={`/product/${item.slug}`} target="_blank">View</Link>}{" "}
                  {resource === "reviews" && item.product && <Link className="btn btn-ghost btn-sm" href={`/product/${item.product.slug}`} target="_blank">Product</Link>}{" "}
                  {resource !== "subscribers" && <Link className="btn btn-ghost btn-sm" href={`/admin/${resource}/${item._id}`}>{resource === "contacts" ? "Open" : "Edit"}</Link>}{" "}
                  <button className="btn btn-danger btn-sm" onClick={() => remove(item)}>Delete</button>
                </td>
              </tr>
            ))}
            {data?.items.length === 0 && <tr><td colSpan={cfg.columns.length + 1} className="muted" style={{ textAlign: "center", padding: 30 }}>Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span className="small" style={{ border: 0 }}>Page {page} of {data.pages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      )}
    </>
  );
}
