"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const StoreContext = createContext(null);

export async function api(url, { method = "GET", body } = {}) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export function StoreProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [cart, setCart] = useState({ items: [], count: 0 });
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState(null);
  const [pincode, setPincodeState] = useState("");

  const notify = useCallback((message, type = "ok") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = useCallback(async () => {
    const [me, c] = await Promise.all([api("/api/auth/me").catch(() => ({})), api("/api/cart").catch(() => null)]);
    setUser(me.user || null);
    if (c) setCart(c);
    if (me.user) {
      const w = await api("/api/account/wishlist").catch(() => ({ ids: [] }));
      setWishlist(w.ids || []);
    } else setWishlist([]);
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
    setPincodeState(localStorage.getItem("hoj_pincode") || "");
  }, [refresh]);

  const setPincode = (p) => {
    setPincodeState(p);
    if (p) localStorage.setItem("hoj_pincode", p);
    else localStorage.removeItem("hoj_pincode");
  };

  const addToCart = async (payload, { buyNow = false } = {}) => {
    try {
      const c = await api("/api/cart", { method: "POST", body: payload });
      setCart(c);
      if (buyNow) router.push("/cart");
      else notify("Added to cart");
      return true;
    } catch (e) {
      notify(e.message, "err");
      return false;
    }
  };

  const toggleWishlist = async (productId) => {
    if (!user) {
      notify("Please log in to use your wishlist", "err");
      router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    try {
      const r = await api("/api/account/wishlist", { method: "POST", body: { productId } });
      setWishlist(r.ids);
      notify(r.added ? "Added to wishlist" : "Removed from wishlist");
    } catch (e) {
      notify(e.message, "err");
    }
  };

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    await refresh();
    router.push("/");
    router.refresh();
  };

  return (
    <StoreContext.Provider
      value={{ user, loaded, cart, setCart, wishlist, addToCart, toggleWishlist, notify, refresh, logout, pincode, setPincode }}
    >
      {children}
      {toast && (
        <div key={toast.id} className={`toast ${toast.type === "err" ? "err" : ""}`} role="status">
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
