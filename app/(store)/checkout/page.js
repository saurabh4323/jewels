"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useStore } from "@/components/StoreProvider";
import { CouponBox, OrderSummary } from "@/components/CartBits";
import { AddressForm, emptyAddress } from "@/components/AddressForm";
import { img, inr } from "@/lib/format";
import { LockIcon } from "@/components/Icons";

const SLOTS = ["Standard Delivery (9 AM – 9 PM)", "Morning (9 AM – 1 PM)", "Evening (4 PM – 9 PM)", "Midnight (11 PM – 11:59 PM)"];

function minDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function CheckoutPage() {
  const { cart, user, loaded, refresh, notify, pincode } = useStore();
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState("");
  const [newAddr, setNewAddr] = useState({ ...emptyAddress, pincode: pincode || "" });
  const [useNew, setUseNew] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [deliveryDate, setDeliveryDate] = useState(minDate());
  const [deliverySlot, setDeliverySlot] = useState(SLOTS[0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api("/api/account/addresses").then((d) => {
      setAddresses(d.addresses);
      const def = d.addresses.find((a) => a.isDefault) || d.addresses[0];
      if (def) setAddressId(def._id);
      else setUseNew(true);
    });
    setNewAddr((a) => ({ ...a, name: a.name || user.name, phone: a.phone || user.phone || "" }));
  }, [user]);

  if (!loaded) return <div className="container empty">Loading…</div>;
  if (!cart.items.length)
    return (
      <div className="container empty">
        <h2>Your cart is empty</h2>
        <Link href="/collections/all" className="btn mt-16">Start Shopping</Link>
      </div>
    );

  const placeOrder = async () => {
    setError("");
    setBusy(true);
    try {
      const body = { deliveryDate, deliverySlot, saveAddress };
      if (useNew) body.address = newAddr;
      else body.addressId = addressId;
      const { order } = await api("/api/orders", { method: "POST", body });
      await refresh();
      notify("Test order placed!");
      router.push(`/orders/${order._id}?placed=1`);
    } catch (e) {
      setError(e.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / <Link href="/cart">Cart</Link> / Checkout</div>
      <h1>Checkout</h1>
      <div className="two-col">
        <div>
          {error && <div className="error-box" role="alert">{error}</div>}
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>1. Delivery Address</h3>
            {addresses.length > 0 && (
              <div style={{ display: "grid", gap: 10 }}>
                {addresses.map((a) => (
                  <label key={a._id} className={`addr ${!useNew && addressId === a._id ? "on" : ""}`}>
                    <input type="radio" name="addr" checked={!useNew && addressId === a._id} onChange={() => { setAddressId(a._id); setUseNew(false); }} />
                    <span className="small">
                      <b>{a.name}</b> · {a.phone}<br />
                      {a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} – {a.pincode}
                      {a.isDefault && <span className="pill" style={{ marginLeft: 8 }}>Default</span>}
                    </span>
                  </label>
                ))}
                <label className={`addr ${useNew ? "on" : ""}`}>
                  <input type="radio" name="addr" checked={useNew} onChange={() => setUseNew(true)} />
                  <span className="small"><b>+ Deliver to a new address</b></span>
                </label>
              </div>
            )}
            {useNew && (
              <div className="mt-16">
                <AddressForm value={newAddr} onChange={setNewAddr} />
                <label className="check"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /> Save this address for next time</label>
              </div>
            )}
          </div>

          <div className="card mt-16">
            <h3 style={{ marginBottom: 12 }}>2. Delivery Date & Time</h3>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="ddate">Delivery date</label>
                <input id="ddate" type="date" className="input" min={minDate()} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor="dslot">Time slot</label>
                <select id="dslot" className="select" value={deliverySlot} onChange={(e) => setDeliverySlot(e.target.value)}>
                  {SLOTS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="card mt-16">
            <h3 style={{ marginBottom: 12 }}>3. Review Items</h3>
            {cart.items.map((i) => (
              <div key={i.id} className="row" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <img src={img(i.image, 120)} alt="" style={{ width: 56, height: 56, borderRadius: 8, objectFit: "cover" }} />
                <div className="grow small"><b>{i.title}</b>{i.variant !== "Default" && <> · {i.variant}</>}<br />Qty {i.qty}</div>
                <b>{inr(i.lineTotal)}</b>
              </div>
            ))}
          </div>

          <div className="card mt-16">
            <h3 style={{ marginBottom: 12 }}>4. Payment</h3>
            <div className="pay-disabled">
              <LockIcon width={18} height={18} style={{ verticalAlign: "-4px", marginRight: 6 }} />Online payments are currently disabled. The buttons below are inactive. Use <b>Place Test Order</b> to complete checkout without paying.
            </div>
            <div className="row wrap mt-16">
              <button className="btn btn-ghost" disabled>UPI</button>
              <button className="btn btn-ghost" disabled>Credit / Debit Card</button>
              <button className="btn btn-ghost" disabled>Net Banking</button>
              <button className="btn btn-ghost" disabled>Cash on Delivery</button>
            </div>
            <button className="btn btn-block mt-16" disabled title="Payments are disabled">Pay {inr(cart.total)}</button>
          </div>
        </div>
        <OrderSummary cart={cart}>
          <CouponBox />
          <button className="btn btn-block mt-16" onClick={placeOrder} disabled={busy}>
            {busy ? "Placing order…" : `Place Test Order · ${inr(cart.total)}`}
          </button>
          <p className="help" style={{ textAlign: "center" }}>No payment is taken. This creates a test order.</p>
        </OrderSummary>
      </div>
    </div>
  );
}
