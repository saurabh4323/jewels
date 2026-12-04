"use client";

import Link from "next/link";
import { useState } from "react";
import { api, useStore } from "@/components/StoreProvider";
import { inr } from "@/lib/format";

export function OrderSummary({ cart, children }) {
  return (
    <div className="card summary">
      <h3 style={{ marginBottom: 10 }}>Price Details</h3>
      <div className="sum-row"><span>Subtotal ({cart.count} items)</span><span>{inr(cart.subtotal)}</span></div>
      {cart.discount > 0 && <div className="sum-row" style={{ color: "var(--success)" }}><span>Coupon ({cart.coupon})</span><span>− {inr(cart.discount)}</span></div>}
      <div className="sum-row"><span>Delivery</span><span>{cart.shipping ? inr(cart.shipping) : "FREE"}</span></div>
      <div className="sum-row total"><span>Total</span><span>{inr(cart.total)}</span></div>
      {children}
    </div>
  );
}

export function CouponBox() {
  const { cart, setCart, notify } = useStore();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const apply = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      setCart(await api("/api/cart/coupon", { method: "POST", body: { code } }));
      notify("Coupon applied");
      setCode("");
    } catch (err) {
      notify(err.message, "err");
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => setCart(await api("/api/cart/coupon", { method: "DELETE" }));
  return (
    <div className="mt-16">
      {cart.coupon ? (
        <div className="row between" style={{ border: "1px dashed var(--brand)", borderRadius: 10, padding: "8px 12px" }}>
          <span className="small"><b>{cart.coupon}</b> {cart.couponError ? <span style={{ color: "var(--danger)" }}>· {cart.couponError}</span> : "applied"}</span>
          <button className="link small" onClick={remove}>Remove</button>
        </div>
      ) : (
        <form className="row" onSubmit={apply}>
          <input className="input" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Coupon code" />
          <button className="btn btn-outline" disabled={busy || !code}>Apply</button>
        </form>
      )}
      <Link href="/offers" className="small link" style={{ display: "inline-block", marginTop: 6 }}>View available offers</Link>
    </div>
  );
}
