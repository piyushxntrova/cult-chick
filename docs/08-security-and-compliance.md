# 08 · Security and compliance

> The legal points below flag what to check. They are not legal advice: confirm them with a lawyer and a chartered accountant before launch.

## 1. Security checklist

### Payments and money
- [ ] No card or UPI data ever touches our servers. Razorpay's popup handles it, which keeps us out of most PCI DSS scope.
- [ ] The server computes every amount; browser totals are only compared ([04-api.md](04-api.md)).
- [ ] Razorpay signatures are verified on `/verify` and on every webhook, against the raw body.
- [ ] Webhooks are de-duplicated with `WebhookEvent`, and checkout accepts an `Idempotency-Key`.
- [ ] Stock is reserved and orders are created inside one database transaction.
- [ ] Refunds are limited by role and amount, and logged in `AuditLog`.

### Accounts and access
- [ ] Login has no passwords: an email code or Google. Codes expire after 10 minutes, each code works once, and there are 5 attempts per code.
- [ ] Session cookies are httpOnly, Secure and SameSite=Lax; sessions are rotated on login.
- [ ] Roles are checked in services (`can()`), not only in the user interface. `/admin` is also protected by middleware.
- [ ] OWNER and ADMIN accounts need 2-step verification (Launch).
- [ ] Staff accounts are removed the day someone leaves; access is reviewed every quarter.

### Application
- [ ] Every input is validated with zod; Prisma parameterises queries, so there is no raw SQL with string building.
- [ ] Output is escaped: React escapes by default. Rich text from the admin (policies, blog) is sanitised before rendering.
- [ ] **Security headers:**
  - a Content-Security-Policy that allows only our domain, Razorpay, Cloudinary and the analytics domains;
  - `Strict-Transport-Security`;
  - `X-Content-Type-Options`;
  - `Referrer-Policy`;
  - `frame-ancestors 'none'`.
- [ ] Rate limits on login, forms, checkout and coupon checks ([04-api.md §1](04-api.md#1-conventions)). A CAPTCHA (Turnstile) protects contact, newsletter and login.
- [ ] Coupon codes can't be enumerated: rate-limited, with the same error for "not found" and "not for you".
- [ ] Order pages for guests need a signed token; order numbers alone reveal nothing.
- [ ] File uploads go only from the admin to Cloudinary, with image types only and a size limit.
- [ ] Dependencies: `npm audit` and Dependabot alerts are checked weekly; the lockfile is committed.

### Secrets and infrastructure
- [ ] Secrets live in Vercel environment variables, never in git; `.env` is in `.gitignore`, and `.env.example` lists the names only.
- [ ] Production and test keys are kept fully separate. Preview deployments use Razorpay test keys and a separate database.
- [ ] Database access uses TLS, a strong password, and the provider's network allow-list where it's available.
- [ ] Backups are encrypted at rest, and a restore is tested monthly.
- [ ] Logs and Sentry never contain full addresses, phone numbers, payment payloads or tokens.

## 2. Privacy: India's Digital Personal Data Protection Act, 2023 (DPDP)

- [ ] **Collect only what's needed:** name, email, phone and address, for delivery and support.
- [ ] **Clear notice** at signup and checkout of what is collected and why, with a link to the privacy policy.
- [ ] **Separate opt-ins** for marketing email and WhatsApp (`acceptsEmail`, `acceptsWhatsapp`), never pre-ticked.
- [ ] **Customer rights:**
  - **See and correct their data:** in the account page.
  - **Withdraw consent:** through unsubscribe links.
  - **Ask for deletion:** the Owner anonymises the `User` and keeps orders as long as tax law requires.
- [ ] **A named contact for privacy and grievances** on the site.
- [ ] **Vendors** (Razorpay, Resend, Shiprocket, Cloudinary, Vercel and the database host) listed in the privacy policy; check where each stores data.
- [ ] **A plan for breaches:** who decides, how customers and the authority are told.

## 3. E-commerce and consumer rules (India)

Points from the Consumer Protection (E-Commerce) Rules, 2020, to confirm with a lawyer:
- [ ] **Seller details:** legal name, address, contact details and a grievance officer shown on the site.
- [ ] **Prices:** shown with all charges before payment (shipping, any COD fee). The quote screen already breaks totals down.
- [ ] **Policies:** return, refund, exchange, delivery and cancellation policies are clear and linked at checkout.
- [ ] **Country of origin** shown ("Made in India" is already on the site).
- [ ] **No fake reviews:** the sample testimonials must be replaced with real, verified reviews before launch.

## 4. Tax and invoices (GST)

- [ ] **GST registration number** goes in the `gstNumber` setting.
- [ ] **HSN codes and rates** for each product (your CA confirms them) go in `Variant.hsnCode` / `gstRate`.
- [ ] **Invoices:**
  - **Numbering:** sequential, with a prefix per financial year.
  - **Seller and buyer details:** both on every invoice, including the place of supply.
  - **Tax split:** CGST + SGST within the state, IGST across states.
- [ ] **Credit notes** for refunds.
- [ ] **Records:** orders and invoices kept for as many years as GST law requires, even when a customer deletes their account.

## 5. Cosmetics and product claims

- [ ] **Claims need evidence:** claims on the site ("dermatologically tested", "cruelty-free", "paraben-free", "SPF 50 PA++++", "fades dark spots") must be backed by test reports. The site's comments already say to confirm each claim with the client.
- [ ] **Labels:** the manufacturer's licence, batch and expiry details on packs follow India's cosmetics rules (CDSCO). Batch and expiry tracking is a Later feature in the admin.
- [ ] **Medical language:** avoid claims that sound like treating a disease, and stick to cosmetic claims.
