# cultchick backend architecture

Stack: **Next.js (App Router, TypeScript) · MySQL · Prisma · Razorpay · Auth.js · Resend · Shiprocket**
Style: **modular monolith**. One Next.js app holds both the pages and the API. The code is split into modules by business area.

The first database schema draft is in [`schema.draft.prisma`](schema.draft.prisma).

---

## 1. The big picture

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages: home, shop, product, bag, checkout, account]
    RZP[Razorpay checkout popup]
  end
  subgraph NextApp[Next.js app on Vercel]
    RH[Route handlers / Server actions<br/>validate with zod, check login]
    SV[Services per module<br/>catalog · cart · checkout · orders · payments<br/>customers · subscriptions · promotions · shipping · notifications]
    PR[Prisma client]
    WH[/api/razorpay/webhook/]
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
    catalog/ cart/ checkout/ orders/ payments/ customers/
    subscriptions/ promotions/ shipping/ notifications/ content/ admin/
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

## 7. Feature checklist

### Phase 1: MVP, can take real orders
- [ ] Next.js + TypeScript + Prisma + MySQL project, `.env`, `prisma/seed.ts` with the 4 products
- [ ] Current site served from `public/` inside Next.js, then pages converted one by one
- [ ] Catalog from the database (shop page, product page, prices, stock)
- [ ] Server-side cart: guest cookie, logged-in cart, merge at login, bag drawer reads it
- [ ] Checkout: address form, server-side price calculation, free shipping over ₹999
- [ ] Razorpay: create order, popup, signature check, webhook, `WebhookEvent` de-duplication
- [ ] Cash on delivery with a value limit
- [ ] Order confirmation page and email
- [ ] Login / sign-up (email OTP + Google) and account page (orders, addresses)
- [ ] Newsletter and contact form saved to the database, with an email to the owner
- [ ] Simple admin: orders list, status changes, products, stock

### Phase 2: ready to launch
- [ ] Coupons with limits and expiry, including the "Fill the sheet" game code
- [ ] Subscribe & save 15% with Razorpay Subscriptions, plus pause and cancel in the account
- [ ] Shiprocket: create shipment, AWB, tracking page, status webhooks
- [ ] Cancellations and refunds through the Razorpay API
- [ ] GST invoice PDF and tax fields
- [ ] Low-stock alerts and "notify me when back in stock"
- [ ] SEO: page metadata, sitemap, product structured data
- [ ] Security: rate limits on login and forms, CAPTCHA on contact, admin roles, audit log
- [ ] Monitoring: Sentry error tracking, logs, daily database backups

### Phase 3: growth
- [ ] Verified-buyer reviews (replace the sample testimonials)
- [ ] Abandoned-cart emails, WhatsApp order updates
- [ ] Routine finder results saved to the account
- [ ] Sales dashboard; GA4 and Meta pixel purchase events
- [ ] Referrals and loyalty points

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
3. Prisma schema → first migration → seed products.
4. Catalog → cart → checkout → Razorpay → COD → emails → accounts → admin, each as one small step with a test.
