# 04 · API

All endpoints live in the Next.js app under `/api`. Pages may call services directly through **Server Actions**. These HTTP routes exist for the browser scripts (bag drawer, checkout, Razorpay popup) and for webhooks.

---

## 1. Conventions

- **Format:** JSON in and out, `Content-Type: application/json`.
- **Validation:** every request body and query is checked by a zod schema in `src/modules/<area>/schema.ts`. Unknown fields are stripped.
- **Money:** always integers in **paise**, plus `currency: "INR"`. The browser formats them (₹1,899) and never sends totals.
- **Auth:**
  - **Session:** an Auth.js session cookie (httpOnly, Secure, SameSite=Lax).
  - **Guests:** a guest cart uses the `cc_cart` cookie (httpOnly).
  - **Admin:** routes need a staff role (see [05-admin-panel.md §2](05-admin-panel.md#2-roles-and-permissions)).
- **Errors:** every error uses one shape:

```json
{ "error": { "code": "OUT_OF_STOCK", "message": "Sunscreen SPF 50 has only 2 left.", "details": { "variantId": "…", "available": 2 } } }
```

| HTTP | `code` examples |
|---|---|
| 400 | `VALIDATION_ERROR`, `COUPON_INVALID`, `COUPON_EXPIRED`, `COUPON_MIN_NOT_MET`, `COD_NOT_AVAILABLE` |
| 401 | `UNAUTHENTICATED` |
| 403 | `FORBIDDEN` (wrong role) |
| 404 | `NOT_FOUND` |
| 409 | `OUT_OF_STOCK`, `PRICE_CHANGED`, `INVALID_STATUS_CHANGE`, `ALREADY_PROCESSED` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL` (details logged, not shown) |

- **Rate limits:**
  - **Login code requests:** 5 per email per hour.
  - **Contact and newsletter:** 5 per IP per hour.
  - **Checkout:** 20 per IP per hour.
  - **Coupon checks:** 30 per IP per hour.
- **Idempotency:** `POST /api/checkout` accepts an `Idempotency-Key` header. A repeat with the same key returns the first result instead of creating a second order.

---

## 2. Storefront endpoints

### Catalogue (public, cached)
| Method | Path | Returns |
|---|---|---|
| GET | `/api/products` | Active products with variants, price, compare-at price, availability (`inStock`, `lowStock`), images. Query: `collection` |
| GET | `/api/products/[slug]` | One product with details, variants, bundle items and approved reviews summary |

### Cart
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/api/cart` | – | Lines with live prices, subtotal, applied coupon, free-shipping progress |
| POST | `/api/cart/items` | `{ variantId, qty, subscribe }` | Adds to the line, capped at the `maxQtyPerLine` setting and by stock |
| PATCH | `/api/cart/items/[id]` | `{ qty }` | 0 removes |
| DELETE | `/api/cart/items/[id]` | – | |
| POST | `/api/cart/coupon` | `{ code }` | Validates and attaches; returns the new totals or a coupon error |
| DELETE | `/api/cart/coupon` | – | |

**Example: `GET /api/cart`**
```json
{
  "items": [{ "id": "ci_1", "variantId": "v_serum30", "name": "Anti Pigmentation Serum", "size": "30 ml", "qty": 1,
              "subscribe": true, "unitPaise": 76415, "linePaise": 76415, "image": "/img/serum.png" }],
  "coupon": null,
  "subtotalPaise": 76415,
  "freeShipping": { "thresholdPaise": 99900, "remainingPaise": 23485 },
  "currency": "INR"
}
```

### Checkout
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/checkout/quote` | `{ email, address, shippingMethod, couponCode? }` | Full breakdown, COD availability and the reason if not available. Also records an `AbandonedCheckout` once an email is given |
| POST | `/api/checkout` | `{ email, phone, address, shippingMethod, method: "RAZORPAY" \| "COD", couponCode?, acceptsEmail, quoteTotalPaise }` | **RAZORPAY:** `{ orderNumber, razorpayOrderId, amountPaise, keyId }` · **COD:** `{ orderNumber }` |
| POST | `/api/razorpay/verify` | `{ orderNumber, razorpayOrderId, razorpayPaymentId, razorpaySignature }` | `{ status: "PAID" \| "PROCESSING" }`. Checks the HMAC signature; the webhook confirms |
| POST | `/api/checkout/retry` | `{ orderNumber }` | A new Razorpay order for an unpaid, unexpired order |
| GET | `/api/orders/[number]` | – | Order status page data. Allowed for the owner of the order, or a guest holding the signed link from the email |

`quoteTotalPaise` is only compared: if the server's total differs, the response is `409 PRICE_CHANGED` with the new quote. The server never charges the browser's number.

### Account (logged in)
| Method | Path | Notes |
|---|---|---|
| GET / PATCH | `/api/account` | Name, phone, marketing consent |
| GET / POST / PATCH / DELETE | `/api/account/addresses[/id]` | |
| GET | `/api/account/orders` | Paginated |
| POST | `/api/account/orders/[number]/cancel` | Only before PACKED; starts the refund if prepaid |
| GET | `/api/account/orders/[number]/invoice` | GST invoice PDF |
| GET | `/api/account/subscriptions` | |
| POST | `/api/account/subscriptions/[id]/(pause\|resume\|skip\|cancel)` | Calls Razorpay, then updates the database |
| POST | `/api/reviews` | `{ productId, rating, title, body }`. Verified only if the user bought the product; stays hidden until approved |

### Auth (Auth.js)
- `/api/auth/*` is handled by Auth.js: email one-time code (Resend) and Google OAuth.

### Forms
| Method | Path | Body |
|---|---|---|
| POST | `/api/newsletter` | `{ email }`, which sends a double opt-in email |
| GET | `/api/newsletter/confirm?token=` | Confirms the subscription |
| GET | `/api/newsletter/unsubscribe?token=` | |
| POST | `/api/contact` | `{ name, email, topic, message, captchaToken }` |

---

## 3. Webhooks (server to server)

| Path | Provider | Events handled | Verification |
|---|---|---|---|
| `/api/razorpay/webhook` | Razorpay | `payment.captured`, `payment.failed`, `refund.processed`, `subscription.activated`, `subscription.charged`, `subscription.halted`, `subscription.cancelled` | `X-Razorpay-Signature` HMAC-SHA256 of the raw body with `RAZORPAY_WEBHOOK_SECRET` |
| `/api/shiprocket/webhook` | Shiprocket | shipment status updates (in transit, delivered, RTO) | Token in a header / secret URL path, as Shiprocket supports |

**Rules for every webhook:**
1. Read the **raw body** and verify the signature first. If it fails, return 400 and do nothing.
2. Insert the event id into `WebhookEvent`. If it already exists, return 200 and stop.
3. Do the minimum work in a transaction (update the payment and order, add an `OrderEvent`), and queue slow work (emails) as `Job` rows.
4. Return 200 quickly. Razorpay retries on errors.

---

## 4. Admin endpoints (`/api/admin/*`, staff only)

Admin pages mostly use Server Actions. The same operations are listed here so the permissions are clear.

| Area | Operations | Minimum role |
|---|---|---|
| Dashboard | `GET /api/admin/stats?from&to` | SUPPORT |
| Orders | list / filter / search, get detail, add note, change status, confirm COD, cancel, refund, packing slip, invoice, export CSV | see the permission matrix in [05-admin-panel.md](05-admin-panel.md) |
| Shipping | book a Shiprocket shipment, print label, cancel shipment | FULFILMENT |
| Products | CRUD products, variants, bundles, collections, images; publish / archive | ADMIN |
| Inventory | adjust stock (reason required), history | FULFILMENT |
| Customers | list / search, detail, tags, notes, export | SUPPORT (export: ADMIN) |
| Discounts | CRUD coupons | ADMIN |
| Content | CRUD content blocks, approve reviews | ADMIN |
| Settings | read and update settings | ADMIN (payments and staff: OWNER) |
| Staff | invite, change role, remove | OWNER |
| Audit log | read | OWNER |

Every admin write:
- checks the role,
- validates the input,
- calls the service,
- writes an `AuditLog` row (and an `OrderEvent` when it touches an order).

---

## 5. Cron / jobs

| Path | Schedule | Work |
|---|---|---|
| `/api/cron/jobs` | every minute | Runs due `Job` rows: emails, Shiprocket sync, subscription follow-ups. Retries up to 5 times with backoff |
| `/api/cron/expire-orders` | every 5 min | Cancels unpaid orders past `expiresAt` and releases their stock |
| `/api/cron/abandoned` | every 15 min | Sends reminders for abandoned checkouts older than 1 hour |
| `/api/cron/low-stock` | daily 09:00 IST | Emails the team about variants under `lowAt` |

Cron routes accept only requests carrying `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron sends it).
