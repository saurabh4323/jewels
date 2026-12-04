import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Cart, Order, Product, User } from "@/lib/models";
import { clean, jsonError, requireUser } from "@/lib/auth";
import { loadCart } from "@/lib/cart";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await connectDB();
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ orders });
}

// Places a TEST order from the current cart. No payment is taken.
export async function POST(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  await connectDB();

  const key = `user:${user._id}`;
  const cart = await loadCart(key);
  if (!cart.items.length) return jsonError("Your cart is empty.");
  if (cart.couponError) return jsonError(cart.couponError);
  const unavailable = cart.items.find((i) => !i.available);
  if (unavailable) return jsonError(`"${unavailable.title}" is out of stock. Please remove it to continue.`);

  // Address: either a saved address id or a new address object.
  let address = null;
  if (body.addressId) {
    const dbUser = await User.findById(user._id).lean();
    address = dbUser.addresses.find((a) => String(a._id) === String(body.addressId));
  } else if (body.address) {
    const a = body.address;
    address = {
      name: clean(a.name, 80),
      phone: clean(a.phone, 15),
      line1: clean(a.line1, 200),
      line2: clean(a.line2, 200),
      city: clean(a.city, 80),
      state: clean(a.state, 80),
      pincode: clean(a.pincode, 6),
    };
  }
  if (!address) return jsonError("Please choose a delivery address.");
  if (!address.name || !address.line1 || !address.city || !address.state) return jsonError("Please complete the delivery address.");
  if (!/^\d{10}$/.test(address.phone || "")) return jsonError("Phone number must be 10 digits.");
  if (!/^\d{6}$/.test(address.pincode || "")) return jsonError("Pincode must be 6 digits.");

  const deliveryDate = clean(body.deliveryDate, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) return jsonError("Please pick a delivery date.");
  const today = new Date().toISOString().slice(0, 10);
  if (deliveryDate < today) return jsonError("Delivery date cannot be in the past.");

  const count = await Order.countDocuments();
  const order = await Order.create({
    number: `HOJ${String(100001 + count)}`,
    user: user._id,
    items: cart.items.map((i) => ({
      product: i.productId,
      slug: i.slug,
      title: i.title,
      image: i.image,
      variant: i.variant,
      price: i.price,
      qty: i.qty,
      message: i.message,
      personalization: i.personalization,
    })),
    address,
    deliveryDate,
    deliverySlot: clean(body.deliverySlot, 40) || "Standard Delivery",
    subtotal: cart.subtotal,
    discount: cart.discount,
    shipping: cart.shipping,
    total: cart.total,
    coupon: cart.coupon,
    status: "placed",
    history: [{ status: "placed", at: new Date() }],
  });

  // Update sales counters and stock, then empty the cart.
  await Promise.all(
    cart.items.map((i) => Product.updateOne({ _id: i.productId }, { $inc: { sold: i.qty, stock: -i.qty } }))
  );
  await Cart.updateOne({ key }, { items: [], coupon: "" });

  if (body.saveAddress && !body.addressId) {
    await User.updateOne({ _id: user._id }, { $push: { addresses: address } });
  }
  return NextResponse.json({ order }, { status: 201 });
}
