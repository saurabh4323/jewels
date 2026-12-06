"use client";

import Link from "next/link";
import { notFound, useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RESOURCES, fieldLabel } from "@/lib/adminConfig";
import { StatusPill } from "@/components/StatusPill";
import { img, inr, minPrice } from "@/lib/format";
import { ChevronL, ChevronR, EditI, EyeI, ExternalI, PlusI, SearchI, StarI, TrashI } from "@/components/admin/AdminIcons";

function get(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
}

const TOGGLE_LABEL = { active: "Visible", approved: "Approved", resolved: "Resolved" };

function Cell({ col, item }) {
  if (col === "price") return <b>{inr(minPrice(item).price)}</b>;
  if (col === "images") return <img className="thumb" src={img(item.images?.[0], 100)} alt="" />;
  if (col === "image") return item.image ? <img className="thumb wide" src={img(item.image, 160)} alt="" /> : <span className="muted">—</span>;
  if (col === "total") return <b>{inr(item.total)}</b>;
  if (col === "number") return <b>#{item.number}</b>;
  if (col === "value") return item.discountType === "percent" ? `${item.value}%` : inr(item.value);
  if (col === "minOrder") return item.minOrder ? inr(item.minOrder) : <span className="muted">—</span>;
  if (col === "createdAt") return <span className="muted nowrap">{new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>;
  if (col === "rating") return <span className="stars-sm" aria-label={`${item.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <StarI key={i} width={14} height={14} className={i < (item.rating || 0) ? "on" : ""} />)}</span>;
  if (col === "status") return <StatusPill status={item.status} />;
  if (col === "stock") return <span className={`pill ${item.stock === 0 ? "red" : item.stock < 10 ? "amber" : "grey"}`}>{item.stock}</span>;
  if (col === "code") return <code className="code-chip">{item.code}</code>;
  const v = get(item, col);
  if (typeof v === "boolean") return <span className={`dot-label ${v ? "on" : ""}`}>{v ? "Yes" : "No"}</span>;
  if (Array.isArray(v)) return v.length ? <span className="tag-list">{v.slice(0, 3).map((t) => <span key={t} className="tag">{t}</span>)}{v.length > 3 && <span className="muted small">+{v.length - 3}</span>}</span> : <span className="muted">—</span>;
  const s = v == null || v === "" ? "—" : String(v);
  return <span className={col === "title" || col === "name" ? "cell-title" : ""}>{s.length > 70 ? s.slice(0, 70) + "…" : s}</span>;
}

export default function ResourceList() {
  const { resource } = useParams();
  const params = useSearchParams();
  const cfg = RESOURCES[resource];
  const [q, setQ] = useState(params.get("q") || "");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => { setQ(params.get("q") || ""); setPage(1); }, [params]);

  const load = useCallback(async () => {
    if (!cfg) return;
    const r = await fetch(`/api/admin/${resource}?q=${encodeURIComponent(q)}&page=${page}&limit=25`);
    const d = await r.json();
    if (!r.ok) return setErr(d.error);
    setErr("");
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
    setData((d) => ({ ...d, items: d.items.map((x) => (x._id === item._id ? { ...x, [key]: !x[key] } : x)) }));
    await fetch(`/api/admin/${resource}/${item._id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: !item[key] }) });
    load();
  };
  const toggleKey = ["active", "approved", "resolved"].find((k) => cfg.columns.includes(k));
  const columns = cfg.columns.filter((c) => c !== toggleKey);
  const from = data ? (page - 1) * 25 + 1 : 0;
  const to = data ? Math.min(page * 25, data.total) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumbs"><Link href="/admin">Dashboard</Link><ChevronR width={14} height={14} /><span>{cfg.label}</span></div>
          <h1>{cfg.label}</h1>
        </div>
        {!cfg.noCreate && <Link href={`/admin/${resource}/new`} className="btn"><PlusI width={18} height={18} />Add {cfg.singular.toLowerCase()}</Link>}
      </div>

      <section className="card list-card">
        <div className="list-tools">
          <div className="search-field">
            <SearchI width={18} height={18} />
            <input className="input" placeholder={`Search ${cfg.label.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search" />
          </div>
          <span className="muted small">{data ? (data.total ? `Showing ${from}–${to} of ${data.total}` : "0 results") : "Loading…"}</span>
        </div>
        {err && <div className="error-box" style={{ margin: "0 16px 12px" }}>{err}</div>}
        <div className="table-wrap">
          <table className="table soft">
            <thead>
              <tr>
                {columns.map((c) => <th key={c}>{c === "images" || c === "image" ? "" : fieldLabel({ name: c.split(".").pop() })}</th>)}
                {toggleKey && <th>{TOGGLE_LABEL[toggleKey]}</th>}
                <th className="ta-r">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!data && Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="sk-row"><td colSpan={columns.length + (toggleKey ? 2 : 1)}><span className="sk" /></td></tr>
              ))}
              {data?.items.map((item) => (
                <tr key={item._id}>
                  {columns.map((c) => <td key={c}><Cell col={c} item={item} /></td>)}
                  {toggleKey && (
                    <td>
                      <button type="button" role="switch" aria-checked={!!item[toggleKey]} aria-label={TOGGLE_LABEL[toggleKey]} className={`switch ${item[toggleKey] ? "on" : ""}`} onClick={() => toggle(item, toggleKey)}><span /></button>
                    </td>
                  )}
                  <td className="ta-r">
                    <div className="row-actions">
                      {resource === "products" && <Link className="icon-act" href={`/product/${item.slug}`} target="_blank" title="View on store" aria-label="View on store"><ExternalI width={17} height={17} /></Link>}
                      {resource === "reviews" && item.product && <Link className="icon-act" href={`/product/${item.product.slug}`} target="_blank" title="View product" aria-label="View product"><ExternalI width={17} height={17} /></Link>}
                      {resource !== "subscribers" && (
                        <Link className="icon-act" href={`/admin/${resource}/${item._id}`} title={resource === "contacts" || resource === "orders" ? "Open" : "Edit"} aria-label={resource === "contacts" || resource === "orders" ? "Open" : "Edit"}>
                          {resource === "contacts" || resource === "orders" ? <EyeI width={17} height={17} /> : <EditI width={17} height={17} />}
                        </Link>
                      )}
                      <button className="icon-act danger" onClick={() => remove(item)} title="Delete" aria-label="Delete"><TrashI width={17} height={17} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {data?.items.length === 0 && (
                <tr><td colSpan={columns.length + (toggleKey ? 2 : 1)}>
                  <div className="empty-mini">
                    <span className="ic olive"><SearchI /></span>
                    <p className="muted small">{q ? `Nothing matches "${q}".` : `No ${cfg.label.toLowerCase()} yet.`}</p>
                    {!cfg.noCreate && !q && <Link href={`/admin/${resource}/new`} className="btn btn-sm">Add the first one</Link>}
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        {data && data.pages > 1 && (
          <div className="pager-bar">
            <span className="muted small">Page {page} of {data.pages}</span>
            <div className="row" style={{ gap: 6 }}>
              <button className="icon-act" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronL width={17} height={17} /></button>
              <button className="icon-act" disabled={page >= data.pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronR width={17} height={17} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
