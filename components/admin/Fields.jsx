"use client";

import { useEffect, useState } from "react";
import { fieldLabel } from "@/lib/adminConfig";
import { img } from "@/lib/format";
import { ChevronL, ChevronR, DownI, UpI, XI } from "@/components/admin/AdminIcons";

let collectionCache = null;
function useCollections() {
  const [list, setList] = useState(collectionCache || []);
  useEffect(() => {
    if (collectionCache) return;
    fetch("/api/admin/collections?limit=200")
      .then((r) => r.json())
      .then((d) => {
        collectionCache = (d.items || []).map((c) => ({ slug: c.slug, title: c.title }));
        setList(collectionCache);
      });
  }, []);
  return list;
}

function StringList({ value = [], onChange, placeholder, preview }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    onChange([...value, v]);
    setDraft("");
  };
  const move = (i, d) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      {preview ? (
        <div className="img-list">
          {value.map((v, i) => (
            <div className="it" key={i}>
              <img src={img(v, 300)} alt="" />
              <div className="row between mt-8">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="Move left"><ChevronL width={15} height={15} /></button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label="Remove"><XI width={15} height={15} /></button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="Move right"><ChevronR width={15} height={15} /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        value.map((v, i) => (
          <div key={i} className="row" style={{ marginBottom: 6 }}>
            <input className="input" value={v} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="Move up"><UpI width={15} height={15} /></button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="Move down"><DownI width={15} height={15} /></button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label="Remove"><XI width={15} height={15} /></button>
          </div>
        ))
      )}
      <div className="row mt-8">
        <input className="input" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn btn-outline btn-sm" onClick={add}>Add</button>
      </div>
    </div>
  );
}

function Variants({ value = [], onChange }) {
  const set = (i, k, v) => onChange(value.map((row, x) => (x === i ? { ...row, [k]: v } : row)));
  return (
    <div>
      <table className="table var-table">
        <thead><tr><th>Option title</th><th>Price ₹</th><th>MRP ₹ (optional)</th><th>In stock</th><th /></tr></thead>
        <tbody>
          {value.map((v, i) => (
            <tr key={i}>
              <td><input className="input" value={v.title} onChange={(e) => set(i, "title", e.target.value)} /></td>
              <td><input className="input" type="number" min="0" value={v.price} onChange={(e) => set(i, "price", e.target.value)} /></td>
              <td><input className="input" type="number" min="0" value={v.compareAtPrice ?? ""} onChange={(e) => set(i, "compareAtPrice", e.target.value)} /></td>
              <td><input type="checkbox" checked={v.available !== false} onChange={(e) => set(i, "available", e.target.checked)} /></td>
              <td><button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label="Remove"><XI width={15} height={15} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn btn-outline btn-sm mt-8" onClick={() => onChange([...value, { title: value.length ? "" : "Default", price: 0, compareAtPrice: null, available: true }])}>+ Add option</button>
    </div>
  );
}

function Testimonials({ value = [], onChange }) {
  const set = (i, k, v) => onChange(value.map((t, x) => (x === i ? { ...t, [k]: v } : t)));
  return (
    <div>
      {value.map((t, i) => (
        <div key={i} className="card" style={{ padding: 12, marginBottom: 8 }}>
          <div className="row">
            <input className="input" placeholder="Name" value={t.name} onChange={(e) => set(i, "name", e.target.value)} />
            <select className="select" style={{ width: 90 }} value={t.rating} onChange={(e) => set(i, "rating", Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}★</option>)}</select>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label="Remove"><XI width={15} height={15} /></button>
          </div>
          <textarea className="textarea mt-8" rows={2} placeholder="Quote" value={t.text} onChange={(e) => set(i, "text", e.target.value)} />
        </div>
      ))}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...value, { name: "", text: "", rating: 5 }])}>+ Add testimonial</button>
    </div>
  );
}

function CollectionPicker({ value, onChange, multiple, allowAll }) {
  const cols = useCollections();
  if (multiple) {
    const set = new Set(value || []);
    return (
      <div className="row wrap" style={{ gap: 6 }}>
        {cols.map((c) => (
          <label key={c.slug} className={`pill ${set.has(c.slug) ? "" : "grey"}`} style={{ cursor: "pointer" }}>
            <input type="checkbox" style={{ marginRight: 4 }} checked={set.has(c.slug)} onChange={(e) => {
              const next = new Set(set);
              if (e.target.checked) next.add(c.slug); else next.delete(c.slug);
              onChange([...next]);
            }} />
            {c.title}
          </label>
        ))}
      </div>
    );
  }
  return (
    <select className="select" value={value || ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">— none —</option>
      {allowAll && <option value="all">All products</option>}
      {cols.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
    </select>
  );
}

export function Field({ field, value, onChange }) {
  const id = `f-${field.name}`;
  let input;
  switch (field.type) {
    case "textarea":
      input = <textarea id={id} className="textarea" rows={field.rows || 4} value={value || ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "number":
      input = <input id={id} className="input" type="number" value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
      break;
    case "bool":
      return (
        <div className="field"><label className="check"><input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> <b>{fieldLabel(field)}</b></label>{field.help && <div className="help">{field.help}</div>}</div>
      );
    case "select":
      input = (
        <select id={id} className="select" value={value ?? field.options[0]} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => <option key={o} value={o}>{o || "— none —"}</option>)}
        </select>
      );
      break;
    case "image":
      input = (
        <div className="row" style={{ alignItems: "flex-start" }}>
          {value && <img src={img(value, 200)} alt="" className="thumb" style={{ width: 90, height: 90 }} />}
          <input id={id} className="input" placeholder="https://… image URL" value={value || ""} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
      break;
    case "images":
      input = <StringList value={value} onChange={onChange} placeholder="Paste an image URL and press Enter" preview />;
      break;
    case "list":
      input = <StringList value={value} onChange={onChange} placeholder="Add a message and press Enter" />;
      break;
    case "tags":
      input = <input id={id} className="input" placeholder="comma, separated, tags" value={Array.isArray(value) ? value.join(", ") : value || ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "collections":
      input = <CollectionPicker multiple value={value} onChange={onChange} />;
      break;
    case "collection":
      input = <CollectionPicker value={value} onChange={onChange} allowAll={field.allowAll} />;
      break;
    case "variants":
      input = <Variants value={value} onChange={onChange} />;
      break;
    case "testimonials":
      input = <Testimonials value={value} onChange={onChange} />;
      break;
    case "date":
      input = <input id={id} className="input" type="date" value={value ? String(value).slice(0, 10) : ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "color":
      input = (
        <div className="row">
          <input type="color" value={value || "#ffffff"} onChange={(e) => onChange(e.target.value)} aria-label={fieldLabel(field)} />
          <input id={id} className="input" placeholder="#hex or empty" value={value || ""} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
      break;
    default:
      input = <input id={id} className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{fieldLabel(field)}{field.required ? " *" : ""}</label>
      {input}
      {field.help && <div className="help">{field.help}</div>}
    </div>
  );
}
