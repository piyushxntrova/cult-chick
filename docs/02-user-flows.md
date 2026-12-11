# 02 · User flows

How each journey moves through the storefront, the API and the database. Endpoint details are in [04-api.md](04-api.md); tables in [03-database.md](03-database.md).

---

## 1. Browse → bag

```mermaid
flowchart TD
  A[Home / Shop / Product page<br/>rendered from the database] --> B{Add to bag}
  B --> C[POST /api/cart/items]
  C --> D{Logged in?}
  D -- yes --> E[User's Cart]
  D -- no --> F[Guest Cart, id in httpOnly cookie]
  E & F --> G[Trolley / fly-to-bag animation, count updates]
  G --> H[Bag drawer reads GET /api/cart]
```

- The bag drawer and the animations from the current site stay; they read the server cart instead of localStorage.
- Stock is **checked** when adding (can't add more than available) but only **reserved** at checkout.
- On login, the guest cart merges into the user's cart (quantities added, capped at 9 per line, as today).

## 2. Checkout — online payment (Razorpay)

```mermaid
sequenceDiagram
  autonumber
  actor S as Shopper
  participant W as Storefront
  participant A as API
  participant DB as MySQL
  participant R as Razorpay
  S->>W: Checkout (email, address, shipping speed, coupon)
  W->>A: POST /api/checkout/quote
  A->>DB: prices, coupon rules, settings
  A-->>W: line totals, discount, shipping, total
  S->>W: Pay
  W->>A: POST /api/checkout {method: RAZORPAY}
  A->>DB: transaction: create Order (PENDING_PAYMENT), reserve stock, expiresAt = now+30m
  A->>R: create order (amount in paise)
  A-->>W: razorpayOrderId, amount, keyId
  W->>R: open popup
  R-->>W: paymentId + signature
  W->>A: POST /api/razorpay/verify
  A-->>W: ok → redirect /order/[number]?thanks=1
  R->>A: webhook payment.captured
  A->>DB: Payment CAPTURED, Order PAID, OrderEvent, Job(send email)
```

**Edge cases**

| Case | What happens |
|---|---|
| Shopper closes the tab after paying | Webhook still marks the order paid and sends the email |
| Payment fails in the popup | Order stays PENDING_PAYMENT; shopper can retry from the same order |
| Never paid | After 30 min a job cancels the order and releases stock |
| Price changed between quote and pay | `/api/checkout` recomputes; if different, returns `PRICE_CHANGED` and the new quote |
| Item sold out meanwhile | `/api/checkout` returns `OUT_OF_STOCK` with the item; nothing is reserved |
| Webhook arrives twice | Second one ignored (`WebhookEvent` id already stored) |
| Paid but order had expired | Payment accepted, stock re-reserved if available, otherwise auto-refund and staff alerted |

## 3. Checkout — cash on delivery

```mermaid
flowchart TD
  A[Choose COD] --> B{Total ≤ COD limit<br/>and pincode allows COD?}
  B -- no --> C[COD option disabled, reason shown]
  B -- yes --> D["POST /api/checkout (method: COD)"]
  D --> E[Order created: status COD_CONFIRMED,<br/>codConfirmedAt empty, stock reserved]
  E --> F[Confirmation page + email]
  F --> G[Support calls / WhatsApps to confirm]
  G -- confirmed --> H[codConfirmedAt set → ready to pack]
  G -- no answer / refused --> I[Cancelled, stock released]
```

The order is created with status `COD_CONFIRMED` (the customer confirmed at checkout); `codConfirmedAt` records the team's own confirmation call. Only orders with `codConfirmedAt` set appear in the packing queue.

## 4. Fulfilment → delivery

```mermaid
flowchart LR
  P[PAID or COD confirmed] --> K[PACKED<br/>packing slip printed]
  K --> S[Book Shiprocket shipment → AWB<br/>SHIPPED, email with tracking]
  S --> D[DELIVERED<br/>Shiprocket webhook]
  S --> R[RTO<br/>returned to origin, stock back in]
  D --> X[Review request email after 7 days]
```

## 5. Account and login

```mermaid
flowchart TD
  L[Log in] --> M{Method}
  M -- Email --> O[Send 6-digit code, valid 10 min] --> V[Enter code] --> IN[Signed in]
  M -- Google --> G[Google consent] --> IN
  IN --> MERGE[Merge guest bag] --> ACC[Account: orders · addresses · subscriptions · details]
```

- Guest checkout is allowed; after paying, guests are offered to create an account with the same email, and past orders are linked by email.

## 6. Subscription (Subscribe & save 15%)

```mermaid
sequenceDiagram
  actor C as Customer
  participant A as API
  participant R as Razorpay
  C->>A: checkout with a "subscribe" line
  A->>R: create subscription (plan = variant, every 2 months, 15% off price)
  R-->>C: authorise mandate (UPI AutoPay / card)
  R->>A: webhook subscription.activated
  loop every 2 months
    R->>A: webhook subscription.charged
    A->>A: create Order (source SUBSCRIPTION, PAID) → normal fulfilment
  end
  C->>A: skip / pause / cancel from the account
  A->>R: pause / resume / cancel subscription
```

## 7. Cancellation and refund

| Who | When | Flow |
|---|---|---|
| Customer | Before PACKED | Account → order → Cancel → status CANCELLED → automatic full refund (prepaid) → email |
| Staff | Any time before delivery | Admin → order → Cancel / Refund (full or partial, reason required) → Razorpay refund API → REFUNDED → email |
| Return after delivery | Within the return window | Support approves → item returned → refund → stock adjusted with reason RETURN |

Refunds arrive in the customer's original payment method (Razorpay standard timeline, usually 5–7 business days).

## 8. Abandoned checkout recovery

1. Shopper enters an email at checkout but doesn't pay → `AbandonedCheckout` row.
2. After 1 hour: reminder email with a link back to the bag (if they gave marketing consent, or as a service email per your policy).
3. If an order is later placed with that email → `recoveredAt` set (feeds the analytics funnel).

## 9. Newsletter and contact

- **Newsletter:** email saved → confirmation email (double opt-in) → `confirmedAt`. Unsubscribe link in every marketing email.
- **Contact form:** saved as `ContactMessage` → email to the team → marked handled in admin.
