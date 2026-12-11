# cultchick backend architecture

Stack: **Next.js (App Router, TypeScript) · MySQL · Prisma · Razorpay · Auth.js · Resend · Shiprocket**
Style: **modular monolith**. One Next.js app holds both the pages and the API. The code is split into modules by business area.

The first database schema draft is in [`schema.draft.prisma`](schema.draft.prisma).

---

## 1. The big picture

```mermaid
flowchart TB
  subgraph Browser
    UI[Pages: home, shop, product, bag, checkout, account]
    RZP[Razorpay checkout popup]
  end
  subgraph NextApp[Next.js app on Vercel]
    RH[Route handlers / Server actions<br/>validate with zod, check login]
    SV[Services per module<br/>catalog · cart · checkout · orders · payments<br/>customers · subscriptions · promotions · shipping · notifications]
    PR[Prisma client]
    WH["/api/razorpay/webhook"]
  end
  DB[(MySQL)]
  RZ[Razorpay API]
  EM[Resend email]
  SH[Shiprocket]
  IMG[Cloudinary images]

  UI --> RH --> SV --> PR --> DB
  UI <--> RZP <--> RZ
  SV --> RZ
  RZ -- payment events --> WH --> SV
  SV --> EM
  SV <--> SH
  UI --> IMG
```

**The three layers, and what each one may do:**

| Layer | Where | Job | Never |
|---|---|---|---|
| Route handler / Server action | `app/api/**/route.ts`, `"use server"` files | Read the request, validate it with zod, check who is logged in, call one service, return JSON | Contain business rules or talk to Prisma directly |
| Service | `src/modules/<area>/service.ts` | Business rules: prices, stock, coupons, order status changes | Read cookies or headers itself, or return HTTP responses |
| Data | `src/lib/db.ts` (Prisma) | Read and write tables, run transactions | Be called from the browser |

---

## 2. Folder layout

```
app/
  (shop)/page.tsx, shop/page.tsx, product/[slug]/page.tsx, cart/, checkout/, account/
  admin/                         (orders, products, stock; admins only)
  api/
    cart/route.ts
    checkout/route.ts            (creates the order + Razorpay order)
    razorpay/verify/route.ts     (checks the signature after the popup)
    razorpay/webhook/route.ts    (source of truth for payments)
    newsletter/route.ts, contact/route.ts
src/
  modules/
    catalog/ cart/ checkout/ orders/ payments/ customers/ subscriptions/
    promotions/ shipping/ notifications/ marketing/ analytics/ content/ admin/
      service.ts   schema.ts (zod)   types.ts
  lib/
    db.ts  auth.ts  razorpay.ts  email.ts  money.ts
prisma/
  schema.prisma   seed.ts   migrations/
```

**Moving the current site over:** first copy the existing HTML, CSS, JS and images into `public/`, so the site keeps working unchanged inside Next.js. Then convert one page at a time into a React page that reads from the database. Start with the shop page and the product page.

---

## 3. Rules that keep the shop safe

1. **The server decides every amount.** The browser sends only `{ productId, variantId, qty, subscribe }` and a coupon code. The server recomputes the subtotal, the 15% subscription saving, coupons, shipping (free over ₹999) and the total.
2. **Money is stored as whole paise** (`Int`): ₹1,899 is `189900`. Never use floats for money.
3. **A payment counts only when Razorpay's signature checks out.** Verify it after the popup (`/api/razorpay/verify`) and again in the webhook. The webhook is the source of truth, because the customer may close the tab.
4. **Webhooks are processed once.** Save each event id in `WebhookEvent` and skip ids already seen.
5. **Stock is reserved in a transaction** when the order is created, and released if payment fails or the order expires after 30 minutes.
6. **Orders copy prices and the address** at purchase time (snapshot), so later edits don't change past orders.
7. **Secrets live in `.env`** and are never imported into browser code: `DATABASE_URL`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, `AUTH_SECRET`. Only `NEXT_PUBLIC_RAZORPAY_KEY_ID` is public.

---

## 4. Data model

```mermaid
erDiagram
  direction LR
  User ||--o{ Address : has
  User ||--o{ Order : places
  User ||--o| Cart : owns
  User ||--o{ Subscription : has
  User ||--o{ Review : writes
  Product ||--o{ Variant : "sold as"
  Product ||--o{ BundleItem : "is bundle"
  Variant ||--o{ BundleItem : "inside bundle"
  Variant ||--|| Inventory : stock
  Cart ||--o{ CartItem : contains
  Variant ||--o{ CartItem : ""
  Order ||--o{ OrderItem : contains
  Variant ||--o{ OrderItem : ""
  Order ||--o{ Payment : "paid by"
  Order ||--o{ Refund : ""
  Order ||--o| Shipment : "shipped as"
  Coupon ||--o{ CouponRedemption : ""
  Order ||--o| CouponRedemption : uses
  Variant ||--o{ Subscription : "refills"
  Product ||--o{ Review : about
```

The product IDs from the current site (`cleanser`, `serum`, `spf`, `ritual`) become `Product.slug`, so links like `product.html?p=serum` map to `/product/serum`.

---

## 5. Online payment flow (Razorpay)

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant N as Next.js API
  participant D as MySQL
  participant R as Razorpay
  B->>N: POST /api/checkout {items, address, coupon}
  N->>D: recompute prices, reserve stock, create Order (PENDING_PAYMENT)
  N->>R: create Razorpay order (amount in paise, receipt = order number)
  R-->>N: razorpay_order_id
  N-->>B: {orderId, razorpay_order_id, amount, key_id}
  B->>R: open checkout popup (UPI / card / netbanking)
  R-->>B: payment_id + signature
  B->>N: POST /api/razorpay/verify
  N->>N: check HMAC signature with key secret
  N-->>B: show "processing", redirect to order page
  R->>N: webhook payment.captured (signed)
  N->>D: if event not seen: Payment CAPTURED, Order PAID
  N->>B: confirmation email (Resend)
```

**COD:** `/api/checkout` with `method: "COD"` creates the order as `COD_CONFIRMED` straight away, with stock reserved and no Razorpay step. Add an order-value limit and a pincode check.

---

## 6. Order status

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: online checkout
  [*] --> COD_CONFIRMED: cash on delivery
  PENDING_PAYMENT --> PAID: webhook payment.captured
  PENDING_PAYMENT --> CANCELLED: payment failed / 30 min expiry
  PAID --> PACKED
  COD_CONFIRMED --> PACKED
  PACKED --> SHIPPED: AWB from Shiprocket
  SHIPPED --> DELIVERED
  SHIPPED --> RTO: returned to origin
  PAID --> CANCELLED: cancelled before packing
  CANCELLED --> REFUNDED: if money was taken
  DELIVERED --> REFUNDED: return accepted
  DELIVERED --> [*]
```

Only `orders/service.ts` changes `Order.status`, through a single `transition(order, to)` function that rejects moves this diagram doesn't allow.

---

## 7. Feature map (modelled on the Shopify admin)

Each Shopify admin section mapped to cultchick. **MVP** = needed to take real orders · **Launch** = before going public · **Later** = growth · **Skip** = not needed for a 3-product D2C brand in India.
Each row names the module folder (`src/modules/…`) and the tables it uses in `schema.draft.prisma`.

### Admin panel (`app/admin/…`)

| Section | Feature | When | Module · tables |
|---|---|---|---|
| **Home** | Today's sales, orders to fulfil, low-stock warnings | MVP | `analytics` · Order, Inventory |
| | Setup checklist, tips | Later | `admin` · Setting |
| **Orders** | List with filters (status, payment, date) | MVP | `orders` · Order |
| | Order detail with timeline and internal notes | MVP | `orders` · OrderEvent |
| | Mark packed / shipped / delivered, cancel | MVP | `orders` · Order, OrderEvent |
| | Print packing slip | MVP | `orders` · Order, OrderItem |
| | Full / partial refunds through Razorpay | Launch | `payments` · Refund, OrderEvent |
| | Returns and RTO | Launch | `orders` · Order (RTO), Shipment |
| | GST invoice PDF | Launch | `orders` · Order, OrderItem (gstRate, hsnCode), Setting |
| | COD confirmation before shipping | Launch | `orders` · Order (codConfirmedAt) |
| | Order tags, CSV export | Launch | `orders` · Order (tags) |
| | Abandoned checkouts + recovery email | Launch | `checkout`, `notifications` · AbandonedCheckout |
| | Draft orders / payment links, order edits | Later | `orders` · Order (source = DRAFT) |
| **Products** | Products, variants (size), price, compare-at price, images, SEO, draft/active | MVP | `catalog` · Product, Variant |
| | Stock per variant | MVP | `catalog` · Inventory, Location |
| | Bundles (Ritual set follows its 3 products' stock) | MVP | `catalog` · BundleItem |
| | Collections (Cleanse / Treat / Protect / Sets) | Launch | `catalog` · Collection, ProductCollection |
| | Inventory history (who changed stock, why) | Launch | `catalog` · InventoryAdjustment |
| | Structured details: ingredients, how to use, skin type | Launch | `catalog` · Product (details JSON) |
| | Gift cards, supplier purchase orders, batch / expiry, more warehouses | Later | new tables then · Location already exists |
| | Transfers between locations | Skip | – |
| **Customers** | List, profile with orders, addresses, total spent | MVP | `customers` · User, Address, Order |
| | Marketing consent (email / WhatsApp), tags, notes, CSV export | Launch | `customers` · User (acceptsEmail, acceptsWhatsapp, tags, note) |
| | Segments (e.g. bought serum 60+ days ago, not subscribed) | Later | `customers` · queries over Order |
| | B2B pricing | Skip | – |
| **Content** | Editable FAQ, policies, announcement bar, home blocks | Launch | `content` · ContentBlock |
| | Blog / skincare journal, files, menus | Later | `content` · ContentBlock (type = POST) |
| **Discounts** | Codes and automatic discounts: %, flat ₹, free shipping, buy X get Y; minimum, limits, per-customer, dates; "Fill the sheet" codes | Launch | `promotions` · Coupon, CouponRedemption |
| | First-order, segment-only, stacking rules | Later | `promotions` · Coupon |
| **Marketing** | Newsletter list, abandoned-cart email | Launch | `notifications` · NewsletterSubscriber, AbandonedCheckout |
| | Welcome series, reorder reminder (45–60 days), win-back, WhatsApp, UTM, referrals | Later | `marketing` · Job, Order (utm) |
| **Analytics** | Sales by day, orders, average order value | MVP | `analytics` · Order |
| | Top products, funnel (visit → bag → checkout → paid), COD vs prepaid, RTO rate | Launch | `analytics` · Order, OrderItem, AbandonedCheckout |
| | Live view, repeat-purchase cohorts, subscription revenue, GA4 / Meta pixel | Later | `analytics` · Subscription |
| **Sales channels** | Own storefront | MVP | – |
| | Google Merchant feed, Meta / Instagram catalogue, Amazon / Nykaa | Later | `catalog` · Product |
| | POS (in-store) | Skip | – |
| **Settings** | Payments (Razorpay keys in `.env`, COD on/off and limit), guest checkout, free-shipping threshold and flat rate, store details and GST number, email templates | MVP | `admin` · Setting |
| | Staff accounts and roles (Owner, Admin, Fulfilment, Support), audit log | Launch | `admin` · User (role), AuditLog |
| | GST rate and HSN per product | Launch | `catalog` · Variant (gstRate, hsnCode) |
| | Pincode serviceability and COD pincodes (Shiprocket) | Launch | `shipping` · Setting, Shiprocket API |
| | Policies, domain | Launch | `content` · ContentBlock |
| | Subscription settings, Hindi | Later | `subscriptions` · Setting |
| | Markets / multi-currency | Skip (money keeps a `currency` field, so it can come later) | – |
| **Apps → built in** | Subscribe & save 15% (Razorpay Subscriptions) | Launch | `subscriptions` · Subscription |
| | Reviews (verified buyers, admin approval) | Launch | `content` · Review |
| | Shiprocket shipping | Launch | `shipping` · Shipment, WebhookEvent |
| | Email (Resend) | MVP | `notifications` · Job |
| | WhatsApp (Interakt / Gupshup) | Later | `notifications` · Job |

### Storefront (customer side)

| Feature | When | Module · tables |
|---|---|---|
| Catalogue, bag synced to the server, checkout (prepaid / COD), confirmation | MVP | `catalog`, `cart`, `checkout`, `payments` · Cart, Order, Payment |
| Account: email OTP / Google login, orders, addresses | MVP | `customers` · User, Address |
| Contact and newsletter saved | MVP | `content`, `notifications` · ContactMessage, NewsletterSubscriber |
| Order tracking, apply coupon, reviews, invoice download | Launch | `shipping`, `promotions`, `content`, `orders` |
| Subscription management (pause, skip, cancel), cancel before shipping | Launch | `subscriptions`, `orders` |
| Wishlist, one-tap reorder, saved routine finder, referral link, loyalty points | Later | new tables then |

### Design choices that keep it working long term
- **One module per section.** Admin pages and the storefront call the same services, so a rule (for example a COD limit) lives in one place.
- **Roles from day one.** Every admin action goes through a permission check and is written to `AuditLog`.
- **Order timeline.** Every status change, payment, refund, email and note becomes an `OrderEvent`, which drives the admin timeline, notifications and analytics.
- **Settings in the database (`Setting`), not in code.** The free-shipping threshold, COD limit, GST number and email sender are all editable in the admin.
- **Background jobs (`Job` table + a cron route).** These handle emails, abandoned-cart reminders, releasing unpaid stock and Shiprocket sync. A slow email never blocks checkout.
- **Soft delete and draft status.** Products and coupons are archived, never deleted, so old orders always point at real records.
- **Prices, stock and money on the server.** Money is stored in paise with a `currency` field, and prices and addresses are copied onto each order.

### Build order
1. **MVP:** Settings → Catalog → Cart → Checkout + Razorpay + COD → Orders admin → Customers / accounts → Emails → Dashboard
2. **Launch:** Roles + audit log → Discounts → Shiprocket + tracking → Refunds / RTO → GST invoices → Subscriptions → Reviews → Content → Abandoned checkouts → Analytics
3. **Later:** whatever the sales data says matters most

---

## 8. AI tools to use while building

| Tool | Use it for |
|---|---|
| Claude Code (plan mode) | Plan each module before coding, write the code step by step, and ask it to explain each file |
| Claude chat | Review this document, discuss trade-offs, learn the concepts (transactions, webhooks, idempotency) |
| Mermaid | The diagrams in this file; they render on GitHub and in VS Code |
| `prisma-erd-generator` | Draws the database diagram from `schema.prisma` automatically |
| dbdiagram.io | Sketch tables visually before changing the schema |
| Cursor or VS Code + Copilot | Code completion while typing |
| v0 by Vercel | Quick drafts of admin dashboard screens |
| Razorpay test mode + ngrok | Test payments and webhooks on your computer with test keys |

---

## 9. Order of work

1. Review this document and `schema.draft.prisma` together, and change what doesn't fit.
2. Create the Next.js project and put the current site in `public/`.
3. Prisma schema → first migration → seed products and default settings.
4. Follow the build order in section 7, one module at a time, each with a test.
