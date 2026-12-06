"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import { StatusPill } from "@/components/StatusPill";
import { api, useStore } from "@/components/StoreProvider";
import { img, inr } from "@/lib/format";
import { CalendarIcon, CheckCircleIcon } from "@/components/Icons";

const STEPS = ["placed", "confirmed", "packed", "shipped", "delivered"];

export default function OrderDetailPage() {
  const { id } = useParams();
  const sp = useSearchParams();
  const { notify } = useStore();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api(`/api/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setErr(e.message));
  }, [id]);

  const cancel = async () => {
    if (!confirm("Cancel this order?")) return;
    try {
      const d = await api(`/api/orders/${id}`, { method: "PATCH", body: { action: "cancel" } });
      setOrder(d.order);
      notify("Order cancelled");
    } catch (e) {
      notify(e.message, "err");
    }
  };

  if (err) return <AccountShell title="Order"><div className="error-box">{err}</div></AccountShell>;
  if (!order) return <AccountShell title="Order"><p className="muted">Loading…</p></AccountShell>;
  const stepIdx = STEPS.indexOf(order.status);

  return (
    <AccountShell title={`Order #${order.number}`}>
      {sp.get("placed") && (
        <div className="ok-box" role="status">
          <CheckCircleIcon width={18} height={18} style={{ verticalAlign: "-4px", marginRight: 6 }} />Your test order has been placed! No payment was taken. Order number <b>{order.number}</b>.
        </div>
      )}
      <div className="card">
        <div className="row between wrap">
          <div className="small muted">Placed on {new Date(order.createdAt).toLocaleString("en-IN")}</div>
          <div className="row"><StatusPill status={order.status} /><span className="pill grey">Payment: {order.paymentStatus}</span></div>
        </div>
        {order.status === "cancelled" ? (
          <p style={{ color: "var(--danger)" }}>This order was cancelled.</p>
        ) : (
          <div className="timeline">
            {STEPS.map((s, i) => <div key={s} className={i <= stepIdx ? "done" : ""}>{s[0].toUpperCase() + s.slice(1)}</div>)}
          </div>
        )}
        {["placed", "confirmed", "packed"].includes(order.status) && (
          <button className="btn btn-danger btn-sm" onClick={cancel}>Cancel Order</button>
        )}
      </div>

      <div className="two-col" style={{ padding: "16px 0 0" }}>
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>Items</h3>
          {order.items.map((i, idx) => (
            <div key={idx} className="row" style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <img src={img(i.image, 120)} alt="" style={{ width: 60, height: 60, borderRadius: 8, objectFit: "cover" }} />
              <div className="grow small">
                <Link href={`/product/${i.slug}`}><b>{i.title}</b></Link>
                {i.variant !== "Default" && <div>Option: {i.variant}</div>}
                {i.personalization && <div>Personalisation: {i.personalization}</div>}
                {i.message && <div>Message: “{i.message}”</div>}
                <div>Qty {i.qty} × {inr(i.price)}</div>
              </div>
              <b>{inr(i.price * i.qty)}</b>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>Delivery</h3>
          <p className="small" style={{ marginTop: 0 }}>
            <b>{order.address.name}</b> · {order.address.phone}<br />
            {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}<br />
            {order.address.city}, {order.address.state} – {order.address.pincode}
          </p>
          <p className="small row" style={{ gap: 6 }}><CalendarIcon width={16} height={16} /> {order.deliveryDate} · {order.deliverySlot}</p>
          <div className="sum-row small"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
          {order.discount > 0 && <div className="sum-row small"><span>Coupon {order.coupon}</span><span>− {inr(order.discount)}</span></div>}
          <div className="sum-row small"><span>Delivery</span><span>{order.shipping ? inr(order.shipping) : "FREE"}</span></div>
          <div className="sum-row total"><span>Total</span><span>{inr(order.total)}</span></div>
        </div>
      </div>
    </AccountShell>
  );
}
