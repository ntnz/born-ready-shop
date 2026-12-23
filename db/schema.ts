import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const now = sql`(unixepoch())`;

// anyone selling stuff - bands, photographers, whoever
export const artists = sqliteTable("artists", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  instagram: text("instagram").notNull().default(""), // just the handle, no @
  // new signups stay out of the shop until the admin ok's them
  approved: integer("approved", { mode: "boolean" }).notNull().default(false),
  bio: text("bio").default(""),
  logo: text("logo").notNull().default(""), // filename in the uploads folder
  // delivery options. postage is a flat amount per order, in cents
  offerPost: integer("offer_post", { mode: "boolean" }).notNull().default(true),
  postage: integer("postage").notNull().default(0),
  offerPickup: integer("offer_pickup", { mode: "boolean" }).notNull().default(false),
  pickupInfo: text("pickup_info").notNull().default(""), // "at our shows" etc
  // one line that scrolls along the top of the site
  shout: text("shout").notNull().default(""),
  // short code for product numbers, eg "WS" -> WS-001
  code: text("code").notNull().default(""),
  // free text - bank details, "dm us on insta", whatever they want
  paymentInfo: text("payment_info").default(""),
  createdAt: integer("created_at").notNull().default(now),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  artistId: integer("artist_id")
    .notNull()
    .references(() => artists.id),
  expiresAt: integer("expires_at").notNull(),
});

// "forgot password" links. we only keep a hash of the token, the real one is in the email
// page addresses an artist used to have before changing their name, so old links still work
export const oldSlugs = sqliteTable("old_slugs", {
  slug: text("slug").primaryKey(),
  artistId: integer("artist_id")
    .notNull()
    .references(() => artists.id),
});

export const passwordResets = sqliteTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  artistId: integer("artist_id")
    .notNull()
    .references(() => artists.id),
  expiresAt: integer("expires_at").notNull(),
});

// people who run the shop - approving artists and whatever else comes up.
// not artists, they don't sell anything. added with scripts/add-admin.mjs
export const admins = sqliteTable("admins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at").notNull().default(now),
});

export const adminSessions = sqliteTable("admin_sessions", {
  id: text("id").primaryKey(),
  adminId: integer("admin_id")
    .notNull()
    .references(() => admins.id),
  expiresAt: integer("expires_at").notNull(),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artistId: integer("artist_id")
    .notNull()
    .references(() => artists.id),
  num: integer("num").notNull().default(0), // counts up per artist, for the product code
  name: text("name").notNull(),
  description: text("description").default(""),
  price: integer("price").notNull(), // cents
  discount: integer("discount").notNull().default(0), // percent off
  postage: integer("postage"), // cents. null = use the artist's usual postage
  // some things can't be posted (or picked up). only matters if the artist offers it at all
  canPost: integer("can_post", { mode: "boolean" }).notNull().default(true),
  canPickup: integer("can_pickup", { mode: "boolean" }).notNull().default(true),
  // "clothing" gets size tick boxes on the form, "other" doesn't
  kind: text("kind").notNull().default("other"),
  // one per line, eg "Size: S, M, L". blank for stuff like cds
  options: text("options").notNull().default(""),
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull().default(now),
});

// stock is kept per variant - "M / Black", "Red", etc.
// products with no options just get one variant with a blank label
export const variants = sqliteTable("variants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id),
  label: text("label").notNull().default(""),
  stock: integer("stock").notNull().default(0),
  price: integer("price"), // cents, null = same as the product. eg A2 prints cost more than A4
  sort: integer("sort").notNull().default(0),
});

export const photos = sqliteTable("photos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id),
  filename: text("filename").notNull(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  artistId: integer("artist_id")
    .notNull()
    .references(() => artists.id),
  name: text("name").notNull(),
  email: text("email").notNull(),
  address: text("address").notNull(), // blank for pickups
  delivery: text("delivery").notNull().default("post"), // post or pickup
  postage: integer("postage").notNull().default(0),
  note: text("note").default(""),
  message: text("message").notNull().default(""), // artist's note in the "posted" email, eg a tracking number
  total: integer("total").notNull(), // includes postage
  // new -> paid -> sent (or cancelled)
  status: text("status").notNull().default("new"),
  createdAt: integer("created_at").notNull().default(now),
});

// copy name + price in here so old orders don't change if the artist edits the product
export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id),
  productId: integer("product_id").notNull(),
  variantId: integer("variant_id"),
  name: text("name").notNull(),
  variant: text("variant").notNull().default(""),
  price: integer("price").notNull(),
  qty: integer("qty").notNull(),
});

export type Artist = typeof artists.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Variant = typeof variants.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Admin = typeof admins.$inferSelect;
