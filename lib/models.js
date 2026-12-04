import mongoose, { Schema } from "mongoose";

const opts = { timestamps: true };

const VariantSchema = new Schema(
  {
    title: { type: String, default: "Default" },
    price: { type: Number, required: true },
    compareAtPrice: { type: Number, default: null },
    available: { type: Boolean, default: true },
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    images: { type: [String], default: [] },
    optionName: { type: String, default: "" },
    variants: { type: [VariantSchema], default: [] },
    collections: { type: [String], default: [], index: true },
    tags: { type: [String], default: [] },
    badge: { type: String, default: "" },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    sold: { type: Number, default: 0 },
    stock: { type: Number, default: 100 },
    personalizable: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  opts
);
ProductSchema.index({ title: "text", description: "text", tags: "text" });

const CollectionSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    icon: { type: String, default: "" },
    showInMenu: { type: Boolean, default: true },
    showInIconRow: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  opts
);

const BannerSchema = new Schema(
  {
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    image: { type: String, required: true },
    link: { type: String, default: "/collections/all" },
    ctaText: { type: String, default: "Shop Now" },
    placement: { type: String, enum: ["hero", "strip"], default: "hero" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  opts
);

const OfferSchema = new Schema(
  {
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ["percent", "flat"], default: "percent" },
    value: { type: Number, required: true },
    maxDiscount: { type: Number, default: 0 },
    minOrder: { type: Number, default: 0 },
    color: { type: String, default: "#fdf0c2" },
    showOnHome: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
  },
  opts
);

const SectionSchema = new Schema(
  {
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    type: {
      type: String,
      enum: ["products", "tabs", "collections", "offers", "banner-strip", "testimonials"],
      default: "products",
    },
    collectionSlug: { type: String, default: "" },
    tabCollections: { type: [String], default: [] },
    sort: { type: String, enum: ["featured", "newest", "price-asc", "price-desc", "bestselling"], default: "featured" },
    limit: { type: Number, default: 10 },
    background: { type: String, default: "" },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  opts
);

const PageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    footerGroup: { type: String, default: "Policy Info" },
    active: { type: Boolean, default: true },
  },
  opts
);

const SettingsSchema = new Schema(
  {
    key: { type: String, default: "site", unique: true },
    siteName: { type: String, default: "House of Jewels" },
    tagline: { type: String, default: "Jewellery & gifts for every occasion" },
    announcements: { type: [String], default: [] },
    supportEmail: { type: String, default: "support@houseofjewels.test" },
    supportPhone: { type: String, default: "+91 00000 00000" },
    address: { type: String, default: "" },
    freeShippingAbove: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 49 },
    testimonials: { type: [{ name: String, text: String, rating: Number }], default: [] },
    sandboxNotice: { type: String, default: "Demo store — online payments are disabled." },
  },
  opts
);

const AddressSchema = new Schema({
  name: String,
  phone: String,
  line1: String,
  line2: String,
  city: String,
  state: String,
  pincode: String,
  isDefault: { type: Boolean, default: false },
});

const UserSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    addresses: { type: [AddressSchema], default: [] },
    wishlist: { type: [Schema.Types.ObjectId], ref: "Product", default: [] },
    blocked: { type: Boolean, default: false },
  },
  opts
);

const CartItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: String, default: "Default" },
  qty: { type: Number, default: 1, min: 1 },
  message: { type: String, default: "" },
  personalization: { type: String, default: "" },
});

const CartSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    items: { type: [CartItemSchema], default: [] },
    coupon: { type: String, default: "" },
  },
  opts
);

const OrderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product" },
        slug: String,
        title: String,
        image: String,
        variant: String,
        price: Number,
        qty: Number,
        message: String,
        personalization: String,
      },
    ],
    address: AddressSchema,
    deliveryDate: { type: String, default: "" },
    deliverySlot: { type: String, default: "" },
    subtotal: Number,
    discount: { type: Number, default: 0 },
    shipping: { type: Number, default: 0 },
    total: Number,
    coupon: { type: String, default: "" },
    status: {
      type: String,
      enum: ["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
    paymentStatus: { type: String, default: "disabled (test order)" },
    history: { type: [{ status: String, at: Date }], default: [] },
  },
  opts
);

const ReviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    text: { type: String, default: "" },
    approved: { type: Boolean, default: true },
  },
  opts
);

const ReminderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    occasion: { type: String, default: "Birthday" },
    date: { type: String, required: true },
    note: { type: String, default: "" },
  },
  opts
);

const SubscriberSchema = new Schema({ email: { type: String, unique: true, lowercase: true } }, opts);

const ContactSchema = new Schema(
  { name: String, email: String, phone: String, message: String, resolved: { type: Boolean, default: false } },
  opts
);

const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

export const Product = model("Product", ProductSchema);
export const Collection = model("Collection", CollectionSchema);
export const Banner = model("Banner", BannerSchema);
export const Offer = model("Offer", OfferSchema);
export const Section = model("Section", SectionSchema);
export const Page = model("Page", PageSchema);
export const Settings = model("Settings", SettingsSchema);
export const User = model("User", UserSchema);
export const Cart = model("Cart", CartSchema);
export const Order = model("Order", OrderSchema);
export const Review = model("Review", ReviewSchema);
export const Reminder = model("Reminder", ReminderSchema);
export const Subscriber = model("Subscriber", SubscriberSchema);
export const Contact = model("Contact", ContactSchema);
