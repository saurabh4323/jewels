"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, useStore } from "@/components/StoreProvider";
import { CouponBox, OrderSummary } from "@/components/CartBits";
import { img, inr } from "@/lib/format";
import { CartIcon } from "@/components/Icons";

export default function CartPage() {
  const { cart, setCart, loaded, notify, user } = useStore();
  const router = useRouter();

  const update = async (itemId, qty) => {
    try {
      setCart(await api("/api/cart", { method: "PATCH", body: { itemId, qty } }));
    } catch (e) {
      notify(e.message, "err");
    }
  };
  const remove = async (itemId) => {
    setCart(await api(`/api/cart?itemId=${itemId}`, { method: "DELETE" }));
    notify("Removed from cart");
  };

  if (!loaded) return <div className="container empty">Loading your cart…</div>;
  if (!cart.items.length)
    return (
      <div className="container empty">
        <div className="empty-ic"><CartIcon /></div>
        <h2>Your cart is empty</h2>
        <p>Looks like you haven&apos;t added anything yet.</p>
        <Link href="/collections/all" className="btn mt-16">Start Shopping</Link>
      </div>
    );

  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / Cart</div>
      <h1>My Cart ({cart.count})</h1>
      <div className="two-col">
        <div>
          {cart.items.map((i) => (
            <div key={i.id} className="cart-item">
              <Link href={`/product/${i.slug}`}><img src={img(i.image, 200)} alt="" /></Link>
              <div>
                <Link href={`/product/${i.slug}`} style={{ fontWeight: 600 }}>{i.title}</Link>
                {i.variant !== "Default" && <div className="small muted">Option: {i.variant}</div>}
                {i.personalization && <div className="small muted">Personalisation: {i.personalization}</div>}
                {i.message && <div className="small muted">Gift message: “{i.message}”</div>}
                {!i.available && <div className="small" style={{ color: "var(--danger)" }}>Out of stock. Please remove this item.</div>}
                <div className="row mt-8">
                  <div className="qty">
                    <button onClick={() => update(i.id, i.qty - 1)} aria-label={`Decrease quantity of ${i.title}`}>−</button>
                    <span>{i.qty}</span>
                    <button onClick={() => update(i.id, i.qty + 1)} aria-label={`Increase quantity of ${i.title}`}>+</button>
                  </div>
                  <button className="link small" style={{ color: "var(--danger)" }} onClick={() => remove(i.id)}>Remove</button>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="price">{inr(i.lineTotal)}</div>
                {i.compareAtPrice > i.price && <div className="mrp" style={{ margin: 0 }}>{inr(i.compareAtPrice * i.qty)}</div>}
              </div>
            </div>
          ))}
          <Link href="/collections/all" className="link mt-16" style={{ display: "inline-block" }}>‹ Continue shopping</Link>
        </div>
        <OrderSummary cart={cart}>
          <CouponBox />
          <button className="btn btn-block mt-16" onClick={() => router.push(user ? "/checkout" : "/login?next=/checkout")}>
            Proceed to Checkout
          </button>
        </OrderSummary>
      </div>
    </div>
  );
}
