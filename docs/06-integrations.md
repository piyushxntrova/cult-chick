# 06 · Third-party integrations

Each service sits behind one small wrapper in `src/lib/` (for example `razorpay.ts`). Modules call the wrapper, never the vendor SDK directly. If a provider changes, only one file changes.

| Service | Used for | Wrapper | Phase |
|---|---|---|---|
| Razorpay | Online payments, refunds, subscriptions | `src/lib/razorpay.ts` | MVP (subscriptions at Launch) |
| Auth.js | Login with an email code or Google | `src/lib/auth.ts` | MVP |
| Resend | Transactional and newsletter email | `src/lib/email.ts` | MVP |
| Cloudinary | Product and content images | `src/lib/images.ts` | MVP |
| Shiprocket | Shipping labels, AWB, tracking, COD pincodes | `src/lib/shiprocket.ts` | Launch |
| Sentry | Error tracking | `sentry.*.config.ts` | Launch |
| Cloudflare Turnstile (or hCaptcha) | Bot protection on contact, newsletter and login | `src/lib/captcha.ts` | Launch |
| GA4 + Meta pixel | Marketing analytics | `src/lib/analytics.ts` (browser) | Later |
| Interakt / Gupshup | WhatsApp order updates | `src/lib/whatsapp.ts` | Later |

---

## 1. Razorpay

**Accounts and keys**
- **Test mode first.** Test keys start with `rzp_test_`. Live keys come after Razorpay's KYC and website review. The site needs visible policies (refund, shipping, privacy, terms) and contact details for that review.
- **Environment variables:**

```
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxx     # public, used by the popup
RAZORPAY_KEY_SECRET=xxx                     # server only
RAZORPAY_WEBHOOK_SECRET=xxx                 # set when creating the webhook in the dashboard
```

**Payment steps** (see the sequence in [02-user-flows.md §2](02-user-flows.md#2-checkout--online-payment-razorpay))
1. `orders.create({ amount: totalPaise, currency: "INR", receipt: order.number, notes: { orderId } })`
2. The browser opens Checkout.js with `order_id`, prefilled name, email and phone, and the cultchick theme colour.
3. `/api/razorpay/verify` checks `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, KEY_SECRET) === razorpay_signature`.
4. The webhook `payment.captured` is the final confirmation. Payments are set to **auto-capture** in the dashboard.

**Refunds:** `payments.refund(paymentId, { amount, notes: { reason } })`, confirmed by the `refund.processed` webhook.

**Subscriptions (Launch)**
- **Plans:** one Razorpay **Plan** per variant at the discounted price (price × 85%), billed every 2 months.
- **Creating one:** `subscriptions.create({ plan_id, total_count, customer_notify: 1 })`. The customer approves a UPI AutoPay or card mandate.
- **Changes:** pause, resume and cancel through the API. Each `subscription.charged` webhook creates a new order.

**Webhook setup:**
- **URL:** `https://<domain>/api/razorpay/webhook`, with the events listed in [04-api.md §3](04-api.md#3-webhooks-server-to-server).
- **Local testing:** use ngrok (`ngrok http 3000`) and a test webhook pointing at the ngrok URL.

**Test cards and UPI:** use the test cards and UPI IDs from Razorpay's test-mode documentation, including both success and failure cases.

## 2. Auth.js (NextAuth v5)

- **Providers:** an **Email** provider (a 6-digit code or magic link sent through Resend) and **Google**.
- **Adapter:** the Prisma adapter adds `Account`, `Session` and `VerificationToken` to the schema.
- **Session:** database sessions; the cookie is httpOnly, Secure and SameSite=Lax.
- **Callbacks:** add `role` to the session, and merge the guest cart and link past guest orders by email on sign-in.
- **Admin access:**
  - **Routes:** middleware protects `/admin` and `/api/admin`.
  - **Roles:** each service checks `can()`.
  - **Two-step login:** for OWNER and ADMIN, add it at Launch (Google account with 2-step, or an authenticator app).

```
AUTH_SECRET=…            # openssl rand -base64 32
AUTH_URL=https://<domain>
AUTH_GOOGLE_ID=… / AUTH_GOOGLE_SECRET=…
```

## 3. Resend (email)

- **Domain:** verify the sending domain (SPF, DKIM, DMARC records) before launch, e.g. `orders@cultchick.in`.
- **Templates:** built with React Email in `src/modules/notifications/emails/`. The list is in [07-emails-and-notifications.md](07-emails-and-notifications.md).
- **Sending:** always through the `Job` queue, so checkout never waits for email.

```
RESEND_API_KEY=re_…
EMAIL_FROM="cultchick <orders@cultchick.in>"
```

## 4. Cloudinary (images)

- **Uploads:** admin uploads go straight to Cloudinary with a signed upload preset, and the database stores the public id.
- **Delivery:** the storefront uses `next/image` with a Cloudinary loader to get WebP/AVIF in the right size. The existing PNG cut-outs (`img/cut/*.png`) keep their transparency.
- **Migration:** upload the current `img/` files during seeding.

```
CLOUDINARY_CLOUD_NAME=… CLOUDINARY_API_KEY=… CLOUDINARY_API_SECRET=…
```

## 5. Shiprocket (Launch)

- **Auth:** a dedicated API user; the token is refreshed automatically (it expires after a few days).
- **Serviceability:** check the pincode at checkout (delivery estimate, COD allowed) and cache results for 24 hours.
- **Booking:** when staff click "Book shipment", create the order in Shiprocket, assign a courier (cheapest or recommended), get the AWB and generate the label, then save a `Shipment` and set the order to SHIPPED.
- **Tracking:** the webhook (or a sync job every 2 hours) updates the shipment status, and DELIVERED or RTO updates the order.
- **COD:** Shiprocket collects the cash and remits it. Reconciliation (Later) matches remittances to orders.

```
SHIPROCKET_EMAIL=… SHIPROCKET_PASSWORD=… SHIPROCKET_PICKUP_LOCATION="Main warehouse"
SHIPROCKET_WEBHOOK_TOKEN=…
```

## 6. Sentry (Launch)

- Sentry's Next.js SDK on the client, server and edge. Personal data is scrubbed (emails, phones, addresses) before sending.
- **Alerts:** any error in checkout, the webhook or the jobs routes.

## 7. Analytics (Later)

- **Purchase events:** GA4 and the Meta pixel get `view_item`, `add_to_cart`, `begin_checkout` and `purchase`. Purchase is sent once, from the order page, using the order number for de-duplication.
- **Consent:** load them only after cookie consent where required, and respect "decline".
