# 13 · Detailed roadmap: phase by phase, with every integration

This is the full build roadmap. For each phase it explains **why** the phase comes where it does, **what** gets built, **which third-party services** are connected and how, what you need to **sign up for before** you start, how you know it is **done**, and what can go wrong.

It assumes one person building with AI tools, about 25–30 focused hours a week. Weeks are a guide, not a promise. If a phase takes longer, move the dates; do not skip the "done when" checks.

---

## 1. The whole journey at a glance

| Phase | Name | Weeks | Result you can show | Integrations connected |
|---|---|---|---|---|
| Prep | Business and accounts paperwork | Start now, runs in parallel | Accounts applied for, KYC started | Domain, GST, bank, Razorpay KYC, Shiprocket KYC |
| 0 | Foundations | 1 | Old site running inside Next.js, database with 4 products | GitHub, MySQL (Docker), Prisma, Vercel preview |
| 1 | Catalogue and bag | 2–3 | Shop, product pages and bag read from the database | Cloudinary |
| 2 | Checkout and payments | 4–5 | Test payment and COD orders, with confirmation email | Razorpay (test), Resend, ngrok |
| 3 | Customer accounts | 6 | Login, order history, addresses, cancel | Auth.js, Google OAuth, Resend (login codes) |
| 4 | Admin MVP | 7–8 | Team can run a full day of orders from the admin | Cloudinary signed uploads |
| Go-live gate | Soft launch | 9 | First real orders from friends and family | Razorpay live, managed MySQL, domain, Resend domain, Sentry |
| 5 | Launch features | 10–13 | Public launch | Shiprocket, Razorpay Refunds and Subscriptions, Turnstile, GST invoices |
| 6 | Growth | Months 4–6 | Repeat customers and marketing loops | GA4, Meta pixel and Conversions API, Search Console, WhatsApp (Interakt or Gupshup), Google Merchant |
| 7 | Scale | Months 6–12 | More channels, less manual work | Marketplaces, accounting export, COD remittance reconciliation |

```mermaid
flowchart LR
    PREP["Prep: domain, GST, bank,<br/>Razorpay and Shiprocket KYC<br/>(runs in parallel from week 1)"]
    subgraph B["Build · weeks 1–8"]
        direction TB
        P0["Phase 0 · Foundations<br/>week 1"] --> P1["Phase 1 · Catalogue and bag<br/>weeks 2–3"] --> P2["Phase 2 · Checkout and payments<br/>weeks 4–5"] --> P3["Phase 3 · Customer accounts<br/>week 6"] --> P4["Phase 4 · Admin MVP<br/>weeks 7–8"]
    end
    subgraph G["Go live · week 9"]
        direction TB
        G1["Live keys, production DB,<br/>domain, Sentry"] --> G2(["Soft launch:<br/>friends and family"])
    end
    subgraph L["Launch · weeks 10–13"]
        direction TB
        L1["Shipping, refunds"] --> L2["Discounts, GST invoices"] --> L3["Subscriptions, reviews"] --> L4["Turnstile, emails, analytics"] --> L5(["Public launch"])
    end
    subgraph A["After launch"]
        direction TB
        A1["Phase 6 · Growth<br/>months 4–6"] --> A2["Phase 7 · Scale<br/>months 6–12"]
    end
    B --> G --> L --> A
    PREP -.-> G1
```

> Each column must be finished before the next one starts. The paperwork runs alongside the build so live keys are ready by week 9.

### Why this order

1. **Foundations first**, because every later phase needs the database and the project structure.
2. **Catalogue before checkout**, because checkout needs real prices and stock from the server.
3. **Checkout before accounts**, because guests can buy. Money coming in matters more than login.
4. **Accounts before admin**, because the admin uses the same login and roles.
5. **Admin before go-live**, because you cannot run real orders from the database by hand.
6. **Shipping, refunds, subscriptions and discounts after the first real orders.** For a few orders a day they can be done manually on each provider's dashboard. Automate them once the basic store is proven.
7. **Marketing integrations last**, because tracking a store that has no traffic yet teaches you nothing.

---

## 2. Prep: paperwork and accounts (start now)

Several providers need business documents and approval time, and that waiting time is outside your control. Start them in week 1 so they are ready by the go-live gate in week 9.

| What | Why it's needed | Typical lead time | Needed by |
|---|---|---|---|
| Domain name (for example `cultchick.in`) | Site, email sending, Razorpay website review | Same day | Phase 2 (for email) |
| Business current account | Razorpay and Shiprocket settlements | 1–2 weeks | Go-live |
| GST registration (GSTIN) | Tax invoices, required for selling online across states | 1–3 weeks | Go-live |
| Razorpay account and KYC | Live payment keys | Several days to 2 weeks after documents | Go-live |
| Shiprocket account and KYC | Booking couriers, COD remittance | A few days | Phase 5 |
| Google Cloud project (OAuth consent screen) | "Continue with Google" login | Same day for basic email and profile access | Phase 3 |
| Meta Business account and verification | WhatsApp Business API, Meta pixel | 1–3 weeks | Phase 6 |
| Trademark search or filing for "cultchick" | Protects the brand name | Months (filing is quick, approval is slow) | Before spending on ads |
| Product documents from the manufacturer | Cosmetics licence details, ingredient list, test reports for claims | Depends on supplier | Before publishing product pages |

**Documents to keep ready** (Razorpay and Shiprocket both ask for some of these): PAN, GST certificate, bank account proof (cancelled cheque or statement), business address proof, and the website URL with visible policies and contact details.

**Website requirements for Razorpay's review:** the live site must show refund, shipping, privacy and terms pages, a contact page with an address, phone and email, and real product prices. Draft these pages in Phase 1 so they are ready.

> This is a planning checklist, not legal or tax advice. Confirm the GST, cosmetics and e-commerce rules with a CA and a lawyer. See [08-security-and-compliance.md](08-security-and-compliance.md).

---

## 3. Every integration in one table

Each service sits behind one wrapper file in `src/lib/`, so changing a provider later only touches that file. Setup details are in [06-integrations.md](06-integrations.md).

| # | Service | What it does for cultchick | Phase | Wrapper | Sign-up and approval | Cost to start |
|---|---|---|---|---|---|---|
| 1 | **GitHub** | Code, history, pull requests, CI | 0 | – | Instant | Free |
| 2 | **MySQL** (Docker locally, managed in production) | The database | 0 / go-live | `src/lib/db.ts` | Instant | Free locally; managed plans are paid monthly |
| 3 | **Prisma** | Database schema, migrations, typed queries | 0 | `src/lib/db.ts` | None (open source) | Free |
| 4 | **Vercel** | Hosting, preview links, cron jobs | 0 | – | Instant | Free plan for building; a paid plan is needed for a commercial store |
| 5 | **Cloudinary** | Product and content images, resizing, WebP and AVIF | 1 | `src/lib/images.ts` | Instant | Free tier |
| 6 | **Razorpay** | Online payments (UPI, cards, netbanking, wallets) | 2 | `src/lib/razorpay.ts` | Test mode instant; live mode after KYC | Per-transaction fee, no monthly fee on the standard plan |
| 7 | **Resend** + React Email | Order emails, login codes, newsletter | 2 | `src/lib/email.ts` | Instant; domain verification via DNS | Free tier for low volume |
| 8 | **ngrok** | Lets Razorpay's webhook reach your laptop during development | 2 | – | Instant | Free plan |
| 9 | **Auth.js** + Google OAuth | Login with an email code or Google | 3 | `src/lib/auth.ts` | Google Cloud consent screen | Free |
| 10 | **Sentry** | Error tracking and alerts | Go-live | `sentry.*.config.ts` | Instant | Free developer tier |
| 11 | **Cloudflare** (DNS) | DNS, SPF, DKIM, DMARC records | Go-live | – | Instant | Free |
| 12 | **Shiprocket** | Courier booking, AWB, labels, tracking, COD pincodes | 5 | `src/lib/shiprocket.ts` | KYC | Pay per shipment |
| 13 | **Razorpay Refunds** | Full and partial refunds | 5 | `src/lib/razorpay.ts` | Included | Included |
| 14 | **Razorpay Subscriptions** | Subscribe and save (UPI AutoPay, card mandates) | 5 | `src/lib/razorpay.ts` | May need activation on your account | Per-charge fee |
| 15 | **Cloudflare Turnstile** | Bot protection on login, contact and newsletter | 5 | `src/lib/captcha.ts` | Instant | Free |
| 16 | **PDF invoices** (`@react-pdf/renderer`) | GST tax invoices and credit notes | 5 | `src/modules/orders/invoice.tsx` | None (library) | Free |
| 17 | **Google Search Console** | Indexing, search performance, sitemap | 6 | – | Domain verification | Free |
| 18 | **GA4** | Website analytics and funnels | 6 | `src/lib/analytics.ts` | Instant | Free |
| 19 | **Meta pixel + Conversions API** | Instagram and Facebook ad tracking | 6 | `src/lib/analytics.ts` + server event | Meta Business account | Free |
| 20 | **Interakt or Gupshup** (WhatsApp Business API) | Order updates and COD confirmation on WhatsApp | 6 | `src/lib/whatsapp.ts` | Meta business verification, template approval | Monthly plan plus per-conversation fee |
| 21 | **Google Merchant Center** | Products in Google Shopping | 6 | `/api/feeds/google` | Account review | Free listings; ads paid |
| 22 | **Meta Commerce catalogue** | Instagram shopping tags | 6 | `/api/feeds/meta` | Commerce account | Free |
| 23 | **Accounting export** (Tally or Zoho Books CSV) | Hand sales and GST data to your CA | 7 | `src/modules/reports` | None | Free (CSV) |
| 24 | **Marketplaces** (Amazon, Nykaa) | More sales channels | 7 | Separate module per channel | Seller approval | Commission per sale |

> Pricing changes often. Check each provider's current pricing page before signing up, and write the numbers you agree to in a "Costs" sheet.

### How the integrations connect

```mermaid
flowchart LR
    C["Customer browser"] --> APP
    ADM["Team in admin"] --> APP
    APP["Next.js app<br/>on Vercel"] <--> DB[("MySQL")]
    subgraph PAY["Money"]
        RZP["Razorpay<br/>payments, refunds,<br/>subscriptions"]
    end
    subgraph SHIP["Delivery"]
        SR["Shiprocket<br/>booking, tracking,<br/>COD pincodes"]
    end
    subgraph MSG["Messages"]
        RS["Resend<br/>email"]
        WA["WhatsApp<br/>Interakt / Gupshup"]
    end
    subgraph PLAT["Platform"]
        AUTH["Auth.js + Google<br/>login"]
        CL["Cloudinary<br/>images"]
        SE["Sentry<br/>errors"]
    end
    subgraph MKT["Marketing"]
        AN["GA4 + Meta pixel"]
        GM["Google Merchant /<br/>Meta catalogue"]
    end
    APP <-->|API + webhook| RZP
    APP <-->|API + webhook| SR
    APP -->|Job queue| RS
    APP -->|Job queue| WA
    APP --> AUTH
    APP --> CL
    APP --> SE
    APP -->|purchase event, feeds| AN
    APP --> GM
```

**One rule for every integration:** your database is the truth. Providers tell you things through **webhooks**, and each webhook is (1) checked with its signature or token, (2) saved in `WebhookEvent` so it is processed only once, then (3) turned into a change on the order plus an `OrderEvent`. Emails and WhatsApp messages are sent from the `Job` queue, never inside a customer's request.

---

## 4. Phase 0: Foundations (week 1)

**Goal:** a working Next.js project with the database, the folder structure and the current design, so every later phase only adds features.

### What you build
- Create the Next.js app: TypeScript, App Router, ESLint, Prettier.
- Git repository on GitHub, a `.env.example`, and a CI workflow that runs lint, type check and tests on every push.
- Copy the current site (HTML, CSS, JS, images) into `public/` and check every page still works at `localhost:3000`.
- MySQL 8 in Docker (`docker compose up`).
- Copy `docs/schema.draft.prisma` to `prisma/schema.prisma`, run the first migration, and write the seed (4 products, variants, settings, one OWNER user).
- `src/lib/db.ts` (one Prisma client), `src/lib/money.ts` (paise helpers), empty module folders in `src/modules/`.
- Add `CLAUDE.md` with the rules from [12-coding-conventions.md](12-coding-conventions.md), so AI tools follow the same patterns.

### Integrations in this phase
| Service | Setup steps |
|---|---|
| GitHub | New private repo, protect `main`, add the CI workflow. |
| MySQL (Docker) | `docker-compose.yml` with MySQL 8, a volume, and `DATABASE_URL` in `.env`. |
| Prisma | `npx prisma migrate dev`, `npx prisma db seed`, `npx prisma studio` to look at data. |
| Vercel | Import the repo, so every push gets a preview link. Production stays off until go-live. |

### Done when
- [ ] The old site runs inside Next.js with no visual change.
- [ ] `prisma studio` shows 4 products with variants and prices in paise.
- [ ] CI passes on GitHub, and Vercel gives a preview link.

### Risks and how to avoid them
| Risk | Avoid it by |
|---|---|
| Rewriting the design while moving it | Copy it as-is first; convert pages to React one at a time in Phase 1. |
| Committing secrets | `.env` in `.gitignore` from the first commit; only `.env.example` is in git. |
| Schema drift later | Change the schema only through migrations, never by hand in the database. |

**AI prompt to start:** "Read CLAUDE.md and docs/architecture.md. Set up Phase 0 from docs/13-detailed-roadmap.md. Do one step at a time and stop after each so I can check it."

---

## 5. Phase 1: Catalogue and bag (weeks 2–3)

**Goal:** products, prices and stock come from the database, and the bag lives on the server.

### What you build
- `catalog` service: list products, get a product by slug, collections.
- Convert the shop and product pages to React server components that read from the database. Keep the current design, animations and the 360° view.
- `cart` service and API (`GET/POST/PATCH/DELETE /api/cart`). The bag drawer, trolley and fly-to-bag animations call the API instead of `localStorage`.
- Guest carts with a cookie id; they merge into the account in Phase 3.
- `Setting` service with seeded defaults (free shipping threshold, COD limit, store details).
- Draft the policy pages (refund, shipping, privacy, terms) and the contact page. Razorpay's review needs them.

### Integrations in this phase
| Service | Setup steps |
|---|---|
| **Cloudinary** | 1. Create an account and a folder `cultchick/products`. 2. Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. 3. Seed script uploads `img/` and `img/cut/*.png` (keep transparency) and saves each public id on `ProductImage`. 4. Use `next/image` with a Cloudinary loader so pages get WebP or AVIF at the right size. |

### Done when
- [ ] Changing a price in `prisma studio` changes it on the site after a reload.
- [ ] The bag survives a reload and works for guests; stock limits are enforced by the server.
- [ ] Images load from Cloudinary, and Lighthouse performance on mobile is 85 or more on the shop page.
- [ ] Policy and contact pages exist (text can still be a draft).

### Risks
| Risk | Avoid it by |
|---|---|
| Animations break during the React move | Move the existing `site.js` and `depot.js` behaviour in step by step and test each button. |
| Prices computed in the browser | The bag only stores variant ids and quantities; totals always come from the server. |

---

## 6. Phase 2: Checkout and payments (weeks 4–5)

**Goal:** a customer can pay online or choose COD, the order is saved correctly, and an email is sent.

### What you build
- `pricing` service: one `quote()` function that works out subtotal, discount, shipping, GST and total in paise. Fully unit tested.
- Checkout page connected to `/api/checkout/quote` and `/api/checkout`.
- Stock is reserved when the order is created and released if payment never completes (expiry cron every 15 minutes).
- COD with the limit from settings.
- `Job` queue table and a worker route called by cron.
- The `order-placed` email.
- `OrderEvent` timeline entries for every change.

### Integrations in this phase

**Razorpay (test mode)**
1. Sign up, stay in **Test mode**, and copy the test key id and secret.
2. Add `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
3. Server: `orders.create` with the amount in paise and the order number as the receipt.
4. Browser: open Razorpay Checkout with the `order_id`, prefilled customer details and the cultchick colour.
5. `/api/razorpay/verify` checks the signature and shows the success page.
6. **Webhook** `/api/razorpay/webhook` for `payment.captured`, `payment.failed`, `order.paid`. Set `RAZORPAY_WEBHOOK_SECRET` and check the `X-Razorpay-Signature` header on every call.
7. Turn on **auto-capture** in the dashboard.
8. Test with Razorpay's test cards and test UPI ids, both success and failure.

**ngrok** — run `ngrok http 3000` and point a test webhook at the ngrok URL, so Razorpay can reach your laptop.

**Resend**
1. Sign up and create an API key (`RESEND_API_KEY`).
2. While building, send from Resend's test sender to your own email.
3. Verify your domain now if it is ready (add the SPF, DKIM and DMARC DNS records), so emails don't go to spam later.
4. Build the `order-placed` template with React Email.

### Done when
- [ ] A test-mode card payment, a failed payment and a COD order each end in the correct order state.
- [ ] Sending the same webhook twice changes nothing the second time.
- [ ] Closing the payment popup leaves the order pending, and it expires and releases stock.
- [ ] The confirmation email arrives within a minute.
- [ ] All payment test cases in [10-testing.md](10-testing.md) pass.

### Risks
| Risk | Avoid it by |
|---|---|
| Marking an order paid from the browser only | The webhook is the source of truth; `/verify` only shows the page. |
| Rounding errors in GST | Integers in paise only; one `quote()` function used everywhere. |
| Overselling the last bottle | Reserve stock inside a database transaction with a conditional update. |

---

## 7. Phase 3: Customer accounts (week 6)

**Goal:** customers can log in, see their orders and addresses, and cancel before packing.

### What you build
- Login with a 6-digit email code or Google.
- Account pages: orders, order detail with timeline, addresses, profile, marketing consent.
- On login: merge the guest bag and link past guest orders with the same email.
- Customer cancel (only before packing), which refunds online payments automatically in Phase 5; until then the team refunds from the Razorpay dashboard.

### Integrations in this phase

**Auth.js (NextAuth v5)**
1. Install Auth.js with the Prisma adapter; migrate to add `Account`, `Session` and `VerificationToken`.
2. `AUTH_SECRET` (generate with `openssl rand -base64 32`) and `AUTH_URL`.
3. Email provider that sends the code through Resend.
4. Callbacks add `role` to the session.

**Google OAuth**
1. In Google Cloud Console create a project and an **OAuth consent screen** (External, app name "cultchick", logo, support email, privacy policy URL).
2. Create an **OAuth client id** (web), with redirect URIs `http://localhost:3000/api/auth/callback/google` and later the production URL.
3. Set `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
4. Publish the consent screen. Only the basic email and profile access is requested, so no extra Google review is needed.

### Done when
- [ ] Login works with an email code and with Google, on phone and desktop.
- [ ] A guest who ordered and then signs up sees that order.
- [ ] A customer can cancel an unpacked order, and the stock comes back.
- [ ] Login codes are limited (5 tries, 10 minutes) and rate limited.

---

## 8. Phase 4: Admin MVP (weeks 7–8)

**Goal:** the team runs a full day of orders from the admin, without touching the database.

### What you build
- Admin layout at `/admin`, protected by middleware.
- Roles OWNER, ADMIN, FULFILMENT, SUPPORT with one `can()` check in every service, plus `AuditLog` for every admin action.
- Home: today's sales, orders to pack, COD orders to confirm, low stock.
- Orders: list with filters, detail with timeline, status actions, internal notes, packing slip print, COD confirmation.
- Products: editor for products, variants, prices, images, SEO and status; inventory adjustments with a reason.
- Customers: list and detail.
- Settings: store details, payments (COD on or off, limit), shipping (free threshold, flat rate), notifications.
- Full list of screens in [05-admin-panel.md](05-admin-panel.md).

### Integrations in this phase
| Service | Setup steps |
|---|---|
| **Cloudinary signed uploads** | Create a signed upload preset; the server signs each upload, and the browser uploads directly to Cloudinary, so large images never pass through your server. |
| **Resend** | Team alert emails (new order, low stock) to the team address. |

### Done when
- [ ] Each role sees only what it should (tested for all 4 roles).
- [ ] A whole order day can be run from the admin: confirm COD, pack, mark shipped, mark delivered.
- [ ] Every admin change shows in the audit log with who, what and when.

> **MVP complete.** The store can take real orders once the go-live gate below is done.

---

## 9. Go-live gate: soft launch (week 9)

**Goal:** move from test to live safely, and take the first real orders from friends and family before announcing publicly.

### Integration switch-over checklist
| Service | What changes for production |
|---|---|
| **Domain + Cloudflare DNS** | Point the domain at Vercel, HTTPS on, `www` redirects to the main domain. |
| **Vercel** | Move to a plan that allows commercial use; set all production environment variables; add the Vercel Cron jobs (`/api/cron/*` with `CRON_SECRET`). |
| **Managed MySQL** | Create the production database (Mumbai region where available), TLS on, daily backups on, run `prisma migrate deploy`, seed only settings and products. |
| **Razorpay live** | After KYC: generate live keys, create the live webhook with a new secret, turn on auto-capture, set the brand logo and colour. |
| **Resend** | Domain verified; send from `orders@` your domain; DMARC policy at least `p=none` with reports. |
| **Google OAuth** | Add the production redirect URI and domain to the consent screen. |
| **Sentry** | Create the project, add `SENTRY_DSN`, upload source maps, remove personal data before sending, alert on checkout, webhook and cron errors. |
| **Uptime check** | A free uptime monitor on the home page and a health route, alerting the owner's email. |

### Done when
- [ ] One real paid order end to end (pay, email, admin, pack, deliver), then refunded from the Razorpay dashboard.
- [ ] One real COD order end to end.
- [ ] A backup restored into a scratch database successfully.
- [ ] 5–20 orders from friends and family, with their feedback written down.

---

## 10. Phase 5: Launch features (weeks 10–13)

**Goal:** automate the manual work from the soft launch and add what a public store needs: shipping, refunds, discounts, subscriptions, reviews, invoices and protection.

### 10.1 Shipping with Shiprocket (week 10)
1. Finish KYC, add the **pickup address** (must match `SHIPROCKET_PICKUP_LOCATION`), and set up the **API user** (a separate user just for the API).
2. `src/lib/shiprocket.ts` logs in, caches the token and refreshes it before it expires.
3. **Pincode check at checkout:** delivery estimate and whether COD is allowed, cached for 24 hours.
4. **Book shipment** button in the admin: create the Shiprocket order → assign the courier → get the AWB → generate the label → save `Shipment` → order becomes SHIPPED → shipped email.
5. **Tracking:** Shiprocket webhook (check the token) plus a sync job every 2 hours as a backup. DELIVERED and RTO update the order.
6. Customer **tracking page** at `/track` (order number + email or phone).

### 10.2 Refunds, returns and RTO (week 10)
- Refunds from the admin (full or partial) through Razorpay, confirmed by the `refund.processed` webhook.
- COD refunds are paid by bank or UPI transfer; the admin records the reference.
- Return requests, RTO handling (stock back after inspection) and credit notes.

### 10.3 Discounts (week 11)
- Percentage, flat amount, free shipping, buy X get Y; minimum order, total and per-customer limits, start and end dates, automatic discounts.
- Move the "Fill the sheet" game codes into the database.
- Applied only inside `quote()`, so the price is always worked out on the server.

### 10.4 GST invoices (week 11)
- Invoice PDF with GSTIN, HSN code, tax rate, and CGST and SGST or IGST depending on the delivery state.
- Invoice numbers in a gap-free series per financial year; credit notes for refunds.
- Download from the account page and the admin; attached to the delivered email.
- Ask your CA to check one sample invoice before launch.

### 10.5 Subscriptions: subscribe and save 15% (week 12)
1. Check that Subscriptions are enabled on your Razorpay account.
2. One Razorpay **Plan** per variant at 85% of the price, billed every 2 months.
3. The customer approves a UPI AutoPay or card mandate in the Razorpay popup.
4. Webhooks: `subscription.activated`, `subscription.charged` (creates a new order), `subscription.halted`, `subscription.cancelled`.
5. Account page: pause, skip the next one, cancel. Admin: list and status.
6. Reminder email 3 days before each charge.

### 10.6 Reviews and content (week 12)
- Reviews only from verified buyers, approved in the admin. Remove the sample testimonials.
- Content editor for FAQ, policies, announcement bar and home-page blocks.

### 10.7 Protection and remaining emails (week 13)
| Service | Setup |
|---|---|
| **Cloudflare Turnstile** | Create a site key and secret; add the widget to login, contact and newsletter; check the token on the server. |
| **Rate limits** | Limits on login codes, checkout, contact and coupon tries. |
| **2-step login for staff** | OWNER and ADMIN must use Google with 2-step on, or an authenticator app. |
| **Abandoned checkout** | Save the checkout when the email is entered; one reminder email after 1 hour if marketing consent was given. |
| **Remaining emails** | Shipped, out for delivery, delivered, cancelled, refunded, subscription reminders (list in [07-emails-and-notifications.md](07-emails-and-notifications.md)). |
| **Analytics page** | Sales, orders, average order value, top products, COD vs prepaid, RTO rate. |

### Before public launch
- [ ] Every test in [10-testing.md](10-testing.md) passes; the manual release checklist is done.
- [ ] Security checklist in [08-security-and-compliance.md](08-security-and-compliance.md) ticked; legal and tax points confirmed with a lawyer and a CA.
- [ ] Policies final, real prices, real reviews only, product claims backed by test reports.
- [ ] Live Razorpay keys and webhook, Shiprocket pickup set, Resend domain verified.
- [ ] Backups and a restore tested, monitoring alerts reaching the owner's email.
- [ ] One real ₹ order end to end, then refunded.
- [ ] Shiprocket pickup tested with one real shipment.
- [ ] Load test on checkout with test keys (for example 50 people checking out at once).

---

## 11. Phase 6: Growth (months 4–6)

**Goal:** bring customers back and measure marketing. Pick the items your data points to; do not build all of them at once.

| Feature | Integration | Setup in short | Why it matters |
|---|---|---|---|
| Search visibility | **Google Search Console** | Verify the domain with a DNS record; submit `/sitemap.xml`; fix indexing issues. | Free traffic for skincare searches. |
| Website analytics | **GA4** | Create a property; load only after cookie consent; send `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (once, with the order number). | See where people drop out of the funnel. |
| Ad tracking | **Meta pixel + Conversions API** | Pixel in the browser after consent, the same `purchase` sent from the server with a shared event id so Meta counts it once. | Instagram ads optimise on real purchases. |
| Order updates on WhatsApp | **Interakt or Gupshup** | Meta business verification, a WhatsApp number, approved templates (order placed, shipped, COD confirmation); send from the `Job` queue; customers can opt out. | Much higher read rate than email in India; COD confirmation cuts RTO. |
| Automations | Resend (+ WhatsApp) | Welcome series, reorder reminder 45–60 days after delivery, win-back after 120 days; only to customers who gave consent. | Skincare is a repeat purchase. |
| Customer segments | – (database) | Saved filters such as "bought serum 60+ days ago, not subscribed". | Better targeted campaigns. |
| Google Shopping | **Google Merchant Center** | Product feed at `/api/feeds/google` (title, price, availability, GTIN or brand, image); account review. | Free product listings on Google. |
| Instagram shopping | **Meta Commerce catalogue** | Product feed at `/api/feeds/meta`; tag products in posts. | Buy from Instagram posts. |
| Blog / skincare journal | – | Articles in the content editor with SEO fields. | Long-term search traffic. |
| Wishlist, one-tap reorder, referral link, loyalty points | – | Built in the existing modules. | Retention and word of mouth. |

**Signals to watch before choosing:** conversion rate, cart abandonment, repeat purchase rate at 60 and 90 days, COD share and RTO rate, and which channel the paying customers came from.

---

## 12. Phase 7: Scale (months 6–12)

Only when order volume makes the manual work painful.

| Need | Solution |
|---|---|
| Your CA spends hours each month on sales data | Monthly GST and sales export (CSV for Tally or Zoho Books); later a direct integration. |
| COD money is hard to match to orders | COD remittance reconciliation: import Shiprocket remittance reports and match them to orders. |
| Cosmetics batches and expiry | Batch and expiry tracking on stock, first-expiry-first-out picking. |
| Second warehouse or a 3PL | Second `Location`, stock per location, choose the nearest one at shipping. |
| Marketplaces (Amazon, Nykaa) | One module per channel; stock synced from your database, orders imported. |
| Slow pages or heavy reports | Database indexes, caching on product pages, a read replica for reports, moving the job worker to a dedicated queue. |
| More staff | Finer permissions, staff activity reports. |
| Hindi site | Translations on products and content. |

---

## 13. Environment variables by phase

| Phase | Variables |
|---|---|
| 0 | `DATABASE_URL` |
| 1 | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| 2 | `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET` |
| 3 | `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` |
| Go-live | `SENTRY_DSN` (+ the live versions of all keys above) |
| 5 | `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, `SHIPROCKET_WEBHOOK_TOKEN`, `TURNSTILE_SECRET`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` |
| 6 | `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `META_CAPI_TOKEN`, `WHATSAPP_API_KEY` |

Test and live keys are never mixed: development and preview use test keys, only production has live keys. Full list in [09-deployment-and-operations.md](09-deployment-and-operations.md).

## 14. Webhooks you will receive

| From | Endpoint | Events | Checked with |
|---|---|---|---|
| Razorpay | `/api/razorpay/webhook` | `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`, `subscription.*` | HMAC SHA256 of the raw body with `RAZORPAY_WEBHOOK_SECRET` |
| Shiprocket | `/api/shiprocket/webhook` | Shipment status changes (picked up, in transit, out for delivery, delivered, RTO) | `SHIPROCKET_WEBHOOK_TOKEN` header |
| WhatsApp provider | `/api/whatsapp/webhook` | Delivery status, replies (for COD confirmation) | Provider's signature or token |

Every webhook: verify → save in `WebhookEvent` (skip if already seen) → update the order → add an `OrderEvent` → reply 200 quickly. Heavy work goes to the `Job` queue.

## 15. Weekly routine while building

| Day | What to do |
|---|---|
| Monday | Pick the week's tasks from this document; write them as GitHub issues. |
| Tuesday–Thursday | Build one task at a time with AI tools: plan → code → test → review the diff yourself → commit. |
| Friday | Test the whole flow on your phone; fix bugs; update the docs if anything changed. |
| Weekend (short) | Check provider applications (KYC, approvals); write down open questions for the CA or supplier. |

**Rules that keep a solo build on track**
1. Never start the next phase until the current "done when" list is ticked.
2. Every change to money, stock or order status gets a test.
3. Read every line the AI writes for payments, webhooks and permissions.
4. Keep this document up to date. If a plan changes, change it here first.

---

## 16. One-page summary

1. **Now:** apply for GST, bank account, domain, Razorpay and Shiprocket KYC.
2. **Weeks 1–3:** Next.js + MySQL + Prisma foundation; catalogue and bag from the database; images on Cloudinary.
3. **Weeks 4–5:** checkout with Razorpay (test) and COD; emails through Resend; webhooks as the source of truth.
4. **Week 6:** login with email code or Google; account pages.
5. **Weeks 7–8:** admin to run orders, products, customers and settings, with roles and an audit log.
6. **Week 9:** switch to live keys, production database, domain, Sentry; soft launch.
7. **Weeks 10–13:** Shiprocket, refunds, discounts, GST invoices, subscriptions, reviews, Turnstile; public launch.
8. **Months 4–6:** Search Console, GA4, Meta, WhatsApp, automations, Google and Instagram shopping.
9. **Months 6–12:** accounting export, COD reconciliation, batches, warehouses, marketplaces.
