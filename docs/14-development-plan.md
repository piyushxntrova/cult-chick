# 14 · Development plan: features and tasks, phase by phase

This is the **developer's work list**. [13-detailed-roadmap.md](13-detailed-roadmap.md) says *when* each phase happens and which services are connected. This document breaks every phase into **features**, and every feature into the **tasks** you actually code, in the order to code them.

**How to read a feature card**
- **ID:** `F<phase>.<number>`, for example `F2.3`. Use it in branch names (`f2.3-razorpay-webhook`), commits and GitHub issues.
- **Size:** S = half a day, M = 1–2 days, L = 3–4 days (one person with AI tools).
- **Needs:** features that must be finished first.
- **Tasks** are grouped by layer, in build order: **DB** (Prisma schema, migration, seed) → **Service** (`src/modules/<area>/service.ts`, business rules) → **API** (route handler or server action) → **UI** (storefront page or component) → **Admin** → **Integration** → **Tests**.
- **Done when** is the acceptance check. A feature is not finished until every line passes.

**Folder pattern for every feature**
```
src/modules/<area>/
  service.ts      business rules, the only place that writes to the database
  schema.ts       zod input validation
  queries.ts      read-only queries for pages
  service.test.ts unit tests
src/app/api/<route>/route.ts   thin: validate → call service → return JSON
src/app/(store)/...            storefront pages
src/app/admin/...              admin pages
```

---

## Backlog overview

| Phase | Features | Total size | Weeks |
|---|---|---|---|
| 0 Foundations | F0.1–F0.6 | ~5 days | 1 |
| 1 Catalogue and bag | F1.1–F1.7 | ~10 days | 2–3 |
| 2 Checkout and payments | F2.1–F2.8 | ~10 days | 4–5 |
| 3 Customer accounts | F3.1–F3.5 | ~5 days | 6 |
| 4 Admin MVP | F4.1–F4.8 | ~10 days | 7–8 |
| Go-live | G.1–G.4 | ~5 days | 9 |
| 5 Launch features | F5.1–F5.12 | ~20 days | 10–13 |
| 6 Growth | F6.1–F6.10 | pick by data | months 4–6 |
| 7 Scale | F7.1–F7.7 | pick by need | months 6–12 |


---

## Phase 0 · Foundations (week 1)

### F0.1 Project setup · S
- [ ] `npx create-next-app` with TypeScript, App Router, ESLint, `src/` folder.
- [ ] Prettier, path alias `@/`, strict TypeScript.
- [ ] `.env.example`, `.gitignore` (includes `.env`), `README` with run steps.
- [ ] `CLAUDE.md` with the rules from [12-coding-conventions.md](12-coding-conventions.md).
- **Done when:** `npm run dev`, `npm run lint` and `npm run typecheck` all pass.

### F0.2 Database and Prisma · M · Needs F0.1
- [ ] **DB:** `docker-compose.yml` with MySQL 8 and a volume; `DATABASE_URL` in `.env`.
- [ ] **DB:** copy `docs/schema.draft.prisma` → `prisma/schema.prisma`; first migration `init`.
- [ ] **DB:** `prisma/seed.ts`: 4 products (3 + Ritual bundle), variants, one `Location`, inventory, default `Setting` rows, one OWNER user.
- [ ] `src/lib/db.ts`: one shared Prisma client.
- **Done when:** `prisma migrate reset` rebuilds everything, and `prisma studio` shows the products.

### F0.3 Shared helpers · S · Needs F0.2
- [ ] `src/lib/money.ts`: paise ↔ rupees, `formatINR()`, percentage maths with rounding rules.
- [ ] `src/lib/errors.ts`: `AppError(code, status)` and one `handle()` wrapper for route handlers.
- [ ] `src/lib/validate.ts`: zod helpers.
- [ ] **Tests:** money rounding cases.
- **Done when:** money tests pass.

### F0.4 Move the current site in · M · Needs F0.1
- [ ] Copy `index.html`, `shop.html`, `product.html`, `css/`, `js/`, `img/` into `public/` unchanged.
- [ ] Check every page, the van, trolley, fly-to-bag and the dot footer at `localhost:3000`.
- **Done when:** the old site works inside Next.js with no visual change.

### F0.5 CI and testing setup · S · Needs F0.1
- [ ] Vitest for unit tests, Playwright for end-to-end tests.
- [ ] GitHub Actions: install → lint → typecheck → unit tests on every push.
- **Done when:** the CI badge is green.

### F0.6 Module skeleton and Vercel preview · S · Needs F0.2
- [ ] Empty folders: `catalog`, `cart`, `pricing`, `checkout`, `payments`, `orders`, `customers`, `promotions`, `shipping`, `subscriptions`, `content`, `notifications`, `analytics`, `admin`, `jobs`.
- [ ] Connect the repo to Vercel for preview links.
- **Done when:** every push gets a preview URL.

---

## Phase 1 · Catalogue and bag (weeks 2–3)

### F1.1 Catalogue service · M · Needs F0.2
- [ ] **Service:** `catalog.listProducts({collection, status})`, `getProductBySlug()`, `getVariant()`, `availableStock(variantId)` (bundle stock = lowest of its parts).
- [ ] **API:** `GET /api/products`, `GET /api/products/[slug]`.
- [ ] **Tests:** bundle stock, draft products hidden, deleted products hidden.
- **Done when:** the API returns products with prices in paise and correct stock.

### F1.2 Images on Cloudinary · S · Needs F1.1
- [ ] **Integration:** `src/lib/images.ts`, Cloudinary loader for `next/image`.
- [ ] **DB:** seed uploads `img/` and `img/cut/*.png` and stores public ids.
- **Done when:** product images load from Cloudinary as WebP/AVIF.

### F1.3 Shop page in React · M · Needs F1.1, F1.2
- [ ] **UI:** `app/(store)/shop/page.tsx` server component reading `catalog.listProducts`.
- [ ] Move the shop card markup and CSS into components; keep the fly-to-bag animation (`CC.fly`) as a client component.
- [ ] Filters by collection; "out of stock" state.
- **Done when:** the shop looks the same as before but prices and stock come from the database.

### F1.4 Product page in React · L · Needs F1.3
- [ ] **UI:** `app/(store)/products/[slug]/page.tsx`: gallery, 360° view, size picker, quantity, subscribe toggle (display only for now), details, FAQ.
- [ ] Keep the trolley animation on "Add to bag" and the van on "Buy now".
- [ ] **SEO:** `generateMetadata` (title, description, Open Graph image), Product JSON-LD.
- **Done when:** every product page renders from the database, with metadata.

### F1.5 Home page in React · M · Needs F1.3
- [ ] **UI:** home sections as components; product blocks read from the database; footer, ribbons and testimonials kept.
- **Done when:** the home page matches the old one, and no page loads data from hard-coded `P` in `site.js` any more.

### F1.6 Server bag (cart) · L · Needs F1.1
- [ ] **DB:** `Cart`, `CartItem` (already in schema); guest cart id in an httpOnly cookie.
- [ ] **Service:** `cart.get()`, `addItem()`, `updateQty()`, `removeItem()`, stock check, max quantity per line.
- [ ] **API:** `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/[id]`, `DELETE /api/cart/items/[id]`.
- [ ] **UI:** bag drawer uses the API (optimistic update + rollback on error); header count from the API.
- [ ] **Tests:** add beyond stock is refused; quantities merge on the same variant.
- **Done when:** the bag survives reload and works for guests; the browser never sends prices.

### F1.7 Settings service and policy pages · S · Needs F0.2
- [ ] **Service:** `settings.get(key)` with typed defaults and a short cache.
- [ ] **UI:** draft pages for refund, shipping, privacy, terms, contact (needed for Razorpay review).
- [ ] **API:** `POST /api/contact` (saved to `ContactMessage`), `POST /api/newsletter` (saved to `NewsletterSubscriber`).
- **Done when:** the free-shipping threshold shown in the bag comes from settings.

---

## Phase 2 · Checkout and payments (weeks 4–5)

### F2.1 Pricing engine · M · Needs F1.6, F1.7
- [ ] **Service:** `pricing.quote(cart, {address, coupon, method})` → lines, subtotal, discount, shipping, GST split (included in price), COD fee if any, total. All in paise.
- [ ] **API:** `POST /api/checkout/quote`.
- [ ] **Tests:** every rule in [03-database.md](03-database.md) money formula; free-shipping boundary (₹998.99 vs ₹999); rounding.
- **Done when:** 100% branch coverage on `pricing`.

### F2.2 Checkout page · M · Needs F2.1
- [ ] **UI:** contact, address (pincode → city/state lookup), payment method choice, order summary from the quote.
- [ ] Validation with zod on client and server; mobile-first layout.
- **Done when:** the summary updates live from the server quote.

### F2.3 Create order and reserve stock · M · Needs F2.1
- [ ] **Service:** `checkout.placeOrder()` in one transaction: re-quote → create `Order` (PENDING_PAYMENT, `expiresAt` = now + 30 min) + `OrderItem` (copy name, price, GST) → reserve stock with a conditional update → `OrderEvent` "created".
- [ ] **API:** `POST /api/checkout` with `Idempotency-Key`.
- [ ] Order number format, e.g. `CC-10001`.
- [ ] **Tests:** two buyers, one bottle left → only one succeeds; repeat request with the same key returns the same order.
- **Done when:** no overselling in the concurrency test.

### F2.4 Razorpay online payment · M · Needs F2.3
- [ ] **Integration:** `src/lib/razorpay.ts` (create order, verify signature, fetch payment, refund).
- [ ] **Service:** `payments.start(order)` creates the Razorpay order and a `Payment` row.
- [ ] **UI:** load Checkout.js, prefill details, handle success, failure and popup close; `/api/checkout/retry`.
- [ ] **API:** `POST /api/razorpay/verify` (signature check, shows the success page only).
- **Done when:** a test card payment reaches the order confirmation page.

### F2.5 Razorpay webhook · M · Needs F2.4
- [ ] **API:** `POST /api/razorpay/webhook`: read raw body → HMAC check → save `WebhookEvent` (unique event id) → `payments.handle(event)`.
- [ ] **Service:** `payment.captured` / `order.paid` → order PAID, `OrderEvent`, queue the email; `payment.failed` → record it.
- [ ] Local testing through ngrok.
- [ ] **Tests:** bad signature → 400; same event twice → processed once; webhook before `/verify` works.
- **Done when:** the order becomes PAID even if the customer closes the tab right after paying.

### F2.6 Cash on delivery · S · Needs F2.3
- [ ] **Service:** COD allowed only if enabled, under the limit and the pincode is allowed; the order is created as COD_CONFIRMED with stock reserved and no Razorpay step; `codConfirmedAt` stays empty until staff confirm it (in the admin from F4.4).
- [ ] **UI:** COD option with the reason when it isn't available.
- **Done when:** COD over the limit is refused by the server, not only hidden in the UI.

### F2.7 Job queue and order email · M · Needs F2.5
- [ ] **DB:** `Job` table (type, payload, runAt, attempts, status).
- [ ] **Service:** `jobs.enqueue()`, `jobs.runDue()` with retries and back-off.
- [ ] **API:** `/api/cron/jobs` protected by `CRON_SECRET`.
- [ ] **Integration:** `src/lib/email.ts` (Resend) + React Email `OrderPlaced` template.
- **Done when:** the confirmation email arrives within a minute, and a failed send retries.

### F2.8 Order expiry and confirmation page · S · Needs F2.3
- [ ] **API:** `/api/cron/expire-orders`: unpaid online orders past `expiresAt` (30 minutes) → CANCELLED, stock released, `OrderEvent`.
- [ ] **UI:** `/order/[number]` confirmation page (needs the email or a signed token to view).
- **Done when:** an abandoned payment releases its stock automatically.

---

## Phase 3 · Customer accounts (week 6)

### F3.1 Login · M · Needs F2.7
- [ ] **Integration:** Auth.js v5, Prisma adapter, Email provider (6-digit code through Resend), Google provider.
- [ ] **DB:** migration for `Account`, `Session`, `VerificationToken`.
- [ ] **UI:** login page and modal, code entry; rate limit and 5-try limit.
- **Done when:** login works with code and Google on phone and desktop.

### F3.2 Guest bag merge and order linking · S · Needs F3.1, F1.6
- [ ] **Service:** on sign-in merge the guest cart into the user's cart; link guest orders with the same verified email.
- **Done when:** a guest who signs up sees their earlier order and keeps their bag.

### F3.3 Account pages · M · Needs F3.1
- [ ] **API:** `GET/PATCH /api/account`, `/api/account/addresses`, `GET /api/account/orders`.
- [ ] **UI:** orders list, order detail with timeline, addresses (default address), profile, marketing consent toggles.
- **Done when:** checkout pre-fills the default address for logged-in customers.

### F3.4 Customer cancel · S · Needs F3.3
- [ ] **Service:** `orders.cancelByCustomer()` only before PACKED; release stock; `OrderEvent`; queue email. Refund automation comes in F5.2.
- [ ] **API:** `POST /api/account/orders/[number]/cancel`.
- **Done when:** a packed order cannot be cancelled by the customer.

### F3.5 Roles in the session · S · Needs F3.1
- [ ] Add `role` to the session; `src/lib/permissions.ts` with `can(user, action)`.
- [ ] Middleware protects `/admin` and `/api/admin`.
- **Done when:** a CUSTOMER gets 403 on any admin route (tested).

---

## Phase 4 · Admin MVP (weeks 7–8)

### F4.1 Admin shell and audit log · M · Needs F3.5
- [ ] **UI:** `app/admin/layout.tsx`: sidebar (Home, Orders, Products, Customers, Settings), top bar, role-aware menu.
- [ ] **Service:** `audit.log(actor, action, entity, before, after)` called by every admin service method.
- **Done when:** every admin write creates an `AuditLog` row.

### F4.2 Home dashboard · S · Needs F4.1
- [ ] **API:** `GET /api/admin/stats?from&to`.
- [ ] **UI:** today's sales, orders to pack, COD to confirm, low-stock list.
- **Done when:** numbers match a manual count from the database.

### F4.3 Orders list · M · Needs F4.1
- [ ] **UI:** table with filters (status, payment, method, date), search by number, email or phone, pagination.
- **Done when:** 1,000 seeded orders list and filter in under a second.

### F4.4 Order detail and status actions · L · Needs F4.3
- [ ] **Service:** one `orders.transition(order, to)` that enforces the state machine in [architecture.md](architecture.md) and writes `OrderEvent`.
- [ ] **UI:** items, customer, address, payment, timeline, internal notes, buttons for Confirm COD (sets `codConfirmedAt`) → Packed → Shipped (manual AWB for now) → Delivered, Cancel.
- [ ] Packing slip print view.
- [ ] **Tests:** illegal transitions refused (e.g. DELIVERED → PACKED).
- **Done when:** a whole day of orders can be run from this screen.

### F4.5 Products editor · L · Needs F4.1, F1.2
- [ ] **UI:** product form (name, slug, description, details, SEO, status), variants (size, price, compare-at, SKU, GST, HSN), image upload (Cloudinary signed upload, reorder, alt text), bundle items.
- [ ] **Service:** validation (unique slug and SKU), soft delete.
- **Done when:** a new product can be created and appears on the shop without touching code.

### F4.6 Inventory · S · Needs F4.5
- [ ] **Service:** `inventory.adjust(variant, delta, reason)` writes `InventoryAdjustment`.
- [ ] **UI:** stock per variant with an adjust dialog and history.
- [ ] Low-stock alert job (`/api/cron/low-stock`).
- **Done when:** every stock change has a reason and a user.

### F4.7 Customers · S · Needs F4.1
- [ ] **UI:** list (search, total spent, orders count), detail (orders, addresses, consent, notes).
- **Done when:** support can find a customer by phone in one search.

### F4.8 Settings screens and staff · M · Needs F4.1
- [ ] **UI:** store details (name, address, GSTIN), payments (COD on/off, limit), shipping (free threshold, flat rate), notifications (team email).
- [ ] Staff: invite by email, set role (OWNER only).
- **Done when:** changing the free-shipping threshold in the admin changes checkout immediately.

---

## Go-live gate (week 9)

| ID | Task | Size |
|---|---|---|
| G.1 | Production database (managed MySQL), `prisma migrate deploy`, backups on, restore tested | M |
| G.2 | Domain + DNS, Vercel production, environment variables, Vercel Cron jobs | S |
| G.3 | Razorpay live keys and live webhook; Resend domain verified; Google OAuth production URL | S |
| G.4 | Sentry (client, server, edge; personal data scrubbed), uptime check, alert emails | S |

**Done when:** one real paid order and one real COD order go end to end, then the paid one is refunded from the Razorpay dashboard. Soft launch to friends and family.

---

## Phase 5 · Launch features (weeks 10–13)

### F5.1 Shiprocket shipping · L · Week 10
- [ ] **Integration:** `src/lib/shiprocket.ts` (token cache, serviceability, create order, assign AWB, label, track).
- [ ] **Service:** `shipping.checkPincode()` (24 h cache) used in checkout; `shipping.book(order)` → `Shipment`, order SHIPPED, email.
- [ ] **API:** `POST /api/shiprocket/webhook` (token check, `WebhookEvent`); sync job every 2 hours.
- [ ] **UI:** pincode check on product and checkout pages; "Book shipment" and "Print label" in admin; `/track` page.
- **Done when:** a test order is booked, tracked and marked DELIVERED from the webhook.

### F5.2 Refunds · M · Week 10 · Needs F2.5
- [ ] **Service:** `payments.refund(order, amount, reason)` → Razorpay refund → `Refund` row PENDING → `refund.processed` webhook → PROCESSED, `OrderEvent`, email.
- [ ] COD refunds: record bank or UPI reference manually.
- [ ] Customer cancel (F3.4) now refunds online payments automatically.
- **Done when:** partial and full refunds work and the total refunded can never exceed the amount paid.

### F5.3 Returns and RTO · M · Week 10 · Needs F5.1
- [ ] **Service:** RTO from webhook → order RTO; "received back" restocks after inspection; return request from the account page (within the return window).
- **Done when:** an RTO order puts stock back only after staff confirm it.

### F5.4 COD confirmation · S · Week 10
- [ ] **Service:** COD orders wait in "to confirm" until staff (or later WhatsApp) confirm; staff confirmation sets `codConfirmedAt`; only orders with it set enter the packing queue.
- **Done when:** unconfirmed COD orders cannot be booked for shipping.

### F5.5 Discounts · L · Week 11
- [ ] **Service:** `promotions.validate(code, cart, user)` and `apply()` inside `pricing.quote`: %, flat, free shipping, buy X get Y; minimum, total limit, per-customer limit, dates, automatic discounts; `CouponRedemption` written when the order is paid.
- [ ] **API:** `POST/DELETE /api/cart/coupon`.
- [ ] **Admin:** discounts list and editor; usage report.
- [ ] Move the "Fill the sheet" codes into the database.
- [ ] **Tests:** each type, each limit, expired code, two orders racing for the last use.
- **Done when:** every discount test passes and totals still match `quote()`.

### F5.6 GST invoices and credit notes · M · Week 11
- [ ] **Service:** invoice number series per financial year (gap-free, assigned on payment or COD delivery); CGST+SGST vs IGST by delivery state.
- [ ] **UI:** PDF with `@react-pdf/renderer`; download in account and admin; attach to the delivered email; credit note on refund.
- **Done when:** your CA approves a sample invoice.

### F5.7 Subscriptions · L · Week 12
- [ ] **Integration:** Razorpay Plans (one per variant at 85%), `subscriptions.create`.
- [ ] **Service:** start, pause, resume, skip, cancel; `subscription.charged` webhook creates a new order; halted handling.
- [ ] **UI:** subscribe option at checkout, mandate approval, account management page.
- [ ] **Admin:** subscriptions list and status.
- [ ] Reminder email 3 days before each charge.
- **Done when:** a test subscription charges, creates an order and can be paused and cancelled.

### F5.8 Reviews · M · Week 12
- [ ] **Service:** only buyers of the product after delivery; one review per product per order; status PENDING → APPROVED/REJECTED.
- [ ] **UI:** review form from the account and the delivered email; stars and list on the product page; Review JSON-LD.
- [ ] **Admin:** moderation queue. Remove sample testimonials.
- **Done when:** a non-buyer cannot post a review.

### F5.9 Content editor · M · Week 12
- [ ] **Admin:** edit FAQ, policies, announcement bar and home blocks (`ContentBlock`), with preview.
- **Done when:** the policy pages and announcement bar change without a deploy.

### F5.10 Abandoned checkouts · S · Week 13
- [ ] **Service:** save checkout once the email is entered; `/api/cron/abandoned` sends one reminder after 1 hour to consenting customers; mark recovered.
- **Done when:** a recovered order is linked to its abandoned checkout.

### F5.11 Protection and staff security · M · Week 13
- [ ] Cloudflare Turnstile on login, contact and newsletter.
- [ ] Rate limits on login codes, checkout, coupon and contact.
- [ ] 2-step login required for OWNER and ADMIN; security headers (CSP, HSTS).
- **Done when:** the security checklist in [08-security-and-compliance.md](08-security-and-compliance.md) is ticked.

### F5.12 Remaining emails and analytics · M · Week 13
- [ ] Emails: shipped, out for delivery, delivered, cancelled, refunded, subscription ones ([07-emails-and-notifications.md](07-emails-and-notifications.md)).
- [ ] **Admin:** analytics page (sales, AOV, top products, COD vs prepaid, RTO rate, funnel); CSV exports for orders and customers.
- **Done when:** the "Before public launch" checklist in [13-detailed-roadmap.md](13-detailed-roadmap.md) is ticked → **public launch**.

---

## Phase 6 · Growth (months 4–6, pick by data)

| ID | Feature | Main tasks | Size |
|---|---|---|---|
| F6.1 | SEO basics | `sitemap.xml`, `robots.txt`, canonical URLs, Search Console verified | S |
| F6.2 | GA4 + consent banner | Consent store; events `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (once, order number as id) | M |
| F6.3 | Meta pixel + Conversions API | Browser pixel after consent; server `Purchase` event with a shared event id | M |
| F6.4 | WhatsApp updates | `src/lib/whatsapp.ts`; templates for placed, shipped, COD confirm; replies confirm COD via webhook; opt-out | L |
| F6.5 | Email automations | Welcome series, reorder reminder 45–60 days after delivery, win-back at 120 days; consent and unsubscribe | M |
| F6.6 | Customer segments | Saved filters, export, use as campaign audience | M |
| F6.7 | Product feeds | `/api/feeds/google` and `/api/feeds/meta` (XML/CSV), Merchant Center and Commerce Manager set up | M |
| F6.8 | Blog / skincare journal | Post type in `ContentBlock`, list and article pages, SEO fields | M |
| F6.9 | Wishlist and one-tap reorder | `Wishlist` table, heart button, "buy again" from order history | M |
| F6.10 | Referrals and loyalty | Referral codes (both get a discount), points on paid orders, redeem at checkout | L |

## Phase 7 · Scale (months 6–12, pick by need)

| ID | Feature | Main tasks | Size |
|---|---|---|---|
| F7.1 | Accounting export | Monthly sales, GST and credit note CSV for Tally or Zoho Books | M |
| F7.2 | COD reconciliation | Import Shiprocket remittance file, match to orders, flag differences | M |
| F7.3 | Batch and expiry | `Batch` table on inventory, first-expiry-first-out, expiry alerts | L |
| F7.4 | Second warehouse / 3PL | Stock per `Location`, choose the location at booking | L |
| F7.5 | Marketplaces | One module per channel: stock push, order import | L each |
| F7.6 | Performance | Indexes from slow-query log, cached product pages, dedicated queue worker | M |
| F7.7 | Hindi | Translations for products, content and emails | L |

---

## Definition of done (every feature)

- [ ] Code follows [12-coding-conventions.md](12-coding-conventions.md); business rules live only in the service.
- [ ] Input validated with zod on the server; permissions checked with `can()` for admin actions.
- [ ] Unit tests for the service; an end-to-end test if it touches checkout, payment or login.
- [ ] Money in paise, no floats; every order change writes an `OrderEvent`.
- [ ] Works on a 375 px phone and on desktop; no console errors.
- [ ] Migration committed; seed updated if needed; `.env.example` updated for new keys.
- [ ] You have read every line of AI-written code for money, stock, webhooks and permissions.
- [ ] Docs updated if behaviour differs from the plan.

## How to build one feature with AI tools

1. **Issue:** copy the feature card into a GitHub issue.
2. **Branch:** `git switch -c f2.5-razorpay-webhook`.
3. **Plan first:** "Read CLAUDE.md, docs/architecture.md and feature F2.5 in docs/14-development-plan.md. Propose the files you will change and the tests you will write. Don't write code yet."
4. **Build layer by layer:** DB → service + tests → API → UI. Run the tests after each layer.
5. **Review:** read the diff yourself; ask the AI for a review focused on security and edge cases.
6. **Check "Done when"** by hand on your phone and desktop.
7. **Merge:** pull request → CI green → merge → check the Vercel preview.

## Critical path

These features block the most others. Finish them carefully before moving on:

`F0.2 Database` → `F1.1 Catalogue` → `F1.6 Bag` → `F2.1 Pricing` → `F2.3 Create order` → `F2.5 Webhook` → `F3.5 Roles` → `F4.4 Order actions` → `G Go-live`
