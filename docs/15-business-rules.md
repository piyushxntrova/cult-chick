# 15 · Business rules

Every rule the cultchick store follows, in one place. The other documents explain *how* things are built; this one says *what the business allows and doesn't allow*.

**How to read it**
- **ID:** `BR-<area>-<number>`, for example `BR-PAY-03`. Quote the ID in code comments, tests and GitHub issues, so a rule can be traced from this document to the code that enforces it.
- **Value:** the number or setting used today. Values in `code` are keys in the `Setting` table, editable in **Admin → Settings**, never hard-coded.
- **Enforced in:** the module (`src/modules/<area>/service.ts`) that must check the rule. The server always enforces a rule; hiding a button in the browser is never enough.
- **Status:** rules marked **(to confirm)** need the owner's decision; rules marked **(proposed)** are a sensible default until the owner says otherwise. Everything else is agreed in the earlier documents.

> Legal, tax and claims rules are a checklist to confirm with a lawyer and a CA, not legal advice.

---

## 1. Money and currency

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-MON-01 | All money is stored and calculated as whole numbers in **paise**. No decimals, no floats. | ₹1 = 100 paise | everywhere (`src/lib/money.ts`) |
| BR-MON-02 | The store sells in Indian rupees only. Every money field also stores its currency so more can be added later. | `INR` | all money fields |
| BR-MON-03 | The server calculates every amount. The browser only shows what the server returned and never sends prices or totals. | – | `pricing` |
| BR-MON-04 | Percentages are rounded to the nearest paisa, once per line, then lines are added up. | – | `pricing` |
| BR-MON-05 | The total shown at checkout must equal, to the paisa, the amount charged by Razorpay or collected on delivery. | – | `pricing`, `payments` |
| BR-MON-06 | Prices include GST. The GST part is worked out per line for the invoice, not added on top. | – | `pricing`, `orders` |

## 2. Catalogue and prices

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-CAT-01 | A product is sold as one or more **variants** (sizes). Each variant has its own SKU, price, compare-at price, GST rate and HSN code. | – | `catalog` |
| BR-CAT-02 | Launch catalogue and prices (placeholders until the owner confirms). **(to confirm)** | Cleanser 100 ml ₹549 · Serum 30 ml ₹899 · Sunscreen 50 ml ₹699 · Complete Ritual set ₹1,899 (compare-at ₹2,147) | seed, `catalog` |
| BR-CAT-03 | Only **ACTIVE** products are shown and sold. DRAFT products are visible only in the admin. | – | `catalog` |
| BR-CAT-04 | Products, variants, coupons and users are **archived, never deleted**, so old orders always point to a real record. | – | `catalog`, `promotions`, `customers` |
| BR-CAT-05 | A compare-at price is shown struck through only when it is higher than the price. | – | `catalog` |
| BR-CAT-06 | Slugs and SKUs are unique. | – | `catalog` |
| BR-CAT-07 | A price change applies only to new quotes and orders. It never changes an order already placed. | – | `orders` (snapshot) |
| BR-CAT-08 | Only Admin and Owner can change products and prices; every change is written to the audit log. | – | `catalog`, `admin` |

## 3. Stock and inventory

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-STK-01 | **Available stock = on hand − reserved.** Only available stock can be sold. | – | `catalog` |
| BR-STK-02 | Stock is **checked** when an item is added to the bag, but only **reserved** when the order is created. | – | `cart`, `checkout` |
| BR-STK-03 | Stock is reserved inside the same database transaction that creates the order, with a conditional update, so the last item can never be sold twice. | – | `checkout` |
| BR-STK-04 | The **Complete Ritual** bundle has no stock of its own. Sets available = the lowest available stock among its three products. Selling one set reserves one of each. | – | `catalog` |
| BR-STK-05 | Reserved stock is released when an order is cancelled or expires unpaid. | – | `orders` |
| BR-STK-06 | Every stock change is recorded with a reason, the user and the time. Reasons: RESTOCK, SALE, RETURN, DAMAGE, CORRECTION. | – | `catalog` (`InventoryAdjustment`) |
| BR-STK-07 | A variant is **low stock** when available stock falls to its `lowAt` level; the team gets a daily low-stock email. | per variant | `catalog`, `notifications` |
| BR-STK-08 | Out-of-stock products stay visible with "out of stock" and cannot be added to the bag. | – | `catalog`, `cart` |
| BR-STK-09 | Only Fulfilment, Admin and Owner can adjust stock. | – | `catalog` (`can()`) |
| BR-STK-10 | One warehouse today; stock is still stored per location so a second warehouse can be added later. | "Main warehouse" | `catalog` |

## 4. Bag (cart)

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-CRT-01 | Guests can use the bag without an account; the guest bag is kept with a secure cookie. | – | `cart` |
| BR-CRT-02 | The bag is stored on the server and survives reloads and new visits on the same device. | – | `cart` |
| BR-CRT-03 | Maximum quantity per line. | `maxQtyPerLine` = 9 | `cart` |
| BR-CRT-04 | Adding the same variant again increases the existing line. A subscription line and a one-time line of the same variant are separate lines. | – | `cart` |
| BR-CRT-05 | You cannot add more than the available stock. | – | `cart` |
| BR-CRT-06 | When a guest logs in, the guest bag merges into the account bag: quantities are added, capped at the line maximum and stock. | – | `cart` |
| BR-CRT-07 | Bag prices are always the live prices; the bag shows progress towards free shipping. | – | `cart`, `pricing` |

## 5. Checkout and order creation

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-CHK-01 | Guest checkout is allowed. Email, phone and a full delivery address with a 6-digit pincode are required. | – | `checkout` |
| BR-CHK-02 | Delivery within India only. | – | `checkout` |
| BR-CHK-03 | When the order is placed, the server recalculates the quote. If the price changed, the order is not created and the customer sees the new total (`PRICE_CHANGED`). | – | `checkout` |
| BR-CHK-04 | If an item sold out in the meantime, the order is not created and nothing is reserved (`OUT_OF_STOCK`). | – | `checkout` |
| BR-CHK-05 | An order **copies** product names, sizes, prices, GST rates, HSN codes and the address at the time of purchase. Later edits never change it. | – | `orders` |
| BR-CHK-06 | Order numbers are human-friendly and sequential. | `CC-10001`, `CC-10002`… | `orders` |
| BR-CHK-07 | Sending the same checkout request twice (same idempotency key) returns the first order; it never creates a second one. | – | `checkout` |
| BR-CHK-08 | All charges (shipping, any COD fee, discounts) are shown before the customer pays. | – | `pricing`, checkout page |
| BR-CHK-09 | Return, refund, shipping and cancellation policies are linked on the checkout page. | – | checkout page |
| BR-CHK-10 | After a guest pays, they are offered an account with the same email; past guest orders are linked to it by email. | – | `customers` |

## 6. Shipping charges and delivery

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-SHP-01 | Standard shipping costs ₹79 and takes 3–5 business days. | `standardShippingPaise` = 7900 | `pricing` |
| BR-SHP-02 | Standard shipping is **free** when the subtotal **after discount** is ₹999 or more. | `freeShippingFromPaise` = 99900 | `pricing` |
| BR-SHP-03 | Express shipping costs ₹149 and takes 1–2 business days. It is never free unless a free-shipping coupon is used. | `expressShippingPaise` = 14900 | `pricing` |
| BR-SHP-04 | A free-shipping coupon sets shipping to ₹0 for either speed. | – | `pricing` |
| BR-SHP-05 | Delivery to a pincode is offered only if the courier serves it (checked with Shiprocket, cached for 24 hours). | – | `shipping` |
| BR-SHP-06 | Delivery estimates shown to customers come from the courier check, not a fixed promise. | – | `shipping` |

**Order total formula** (all in paise, server only):
```
subtotal = Σ line price × qty        (subscription lines at price × (100 − 15) / 100, rounded to the paisa)
discount = coupon result             (never more than the subtotal)
shipping = STANDARD: 0 if (subtotal − discount) ≥ ₹999, else ₹79 · EXPRESS: ₹149 · free-shipping coupon: 0
total    = subtotal − discount + shipping (+ COD fee, if the owner sets one)
GST      = already inside the prices; stored per line for the invoice
```

## 7. Discounts and coupons

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-DSC-01 | Discount types: percentage off, flat ₹ off, free shipping, buy X get Y. | – | `promotions` |
| BR-DSC-02 | A coupon can have: a minimum order value, a total number of uses, a limit per customer, a start date and an end date. | – | `promotions` |
| BR-DSC-03 | A discount can never be more than the subtotal; the total can never go below the shipping charge. | – | `pricing` |
| BR-DSC-04 | One discount per order at launch. Stacking rules come later. | – | `promotions` |
| BR-DSC-05 | If an automatic discount and a code both apply, the customer gets the one that saves more. **(proposed)** | – | `promotions` |
| BR-DSC-06 | Codes are not case-sensitive. | – | `promotions` |
| BR-DSC-07 | Welcome code. | `WELCOME10` = 10% off | `promotions` (seed) |
| BR-DSC-08 | "Fill the sheet" game codes, one use per email. | `PUNCH20` / `PUNCH25` / `PUNCH30` = 20 / 25 / 30% off | `promotions` (seed) |
| BR-DSC-09 | A use is counted only when the order is paid (or the COD order is created), not when the code is typed. | – | `promotions` |
| BR-DSC-10 | When a coupon fails, the customer is told why: expired, minimum not met, already used. For codes that don't exist or aren't for this customer, the same message is shown so codes can't be guessed. | – | `promotions` |
| BR-DSC-11 | Coupon checks are rate limited. | 30 per IP per hour | API |
| BR-DSC-12 | Subscription lines already get 15% off; coupons apply only to one-time lines. **(proposed)** | – | `promotions` |
| BR-DSC-13 | Only Admin and Owner can create or change discounts. A used coupon is archived, never deleted. | – | `promotions` (`can()`) |

## 8. Online payments (Razorpay)

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-PAY-01 | Online payments go through Razorpay only: UPI, cards, netbanking, wallets. Card and UPI details never reach our servers. | – | `payments` |
| BR-PAY-02 | An online order starts as **PENDING_PAYMENT**, with stock reserved and an expiry time. | `orderExpiryMinutes` = 30 | `checkout` |
| BR-PAY-03 | The **Razorpay webhook is the source of truth**. An order becomes PAID only when a signed `payment.captured` (or `order.paid`) webhook arrives, never because the browser says so. | – | `payments` |
| BR-PAY-04 | Every Razorpay response and webhook is signature-checked. Bad signatures are refused and the team is alerted. | – | `payments` |
| BR-PAY-05 | Each webhook event is processed **once**. A repeat is ignored. | – | `payments` (`WebhookEvent`) |
| BR-PAY-06 | Payments are captured automatically. | auto-capture on | Razorpay dashboard |
| BR-PAY-07 | If a payment fails, the order stays PENDING_PAYMENT and the customer can retry on the same order until it expires. | – | `payments` |
| BR-PAY-08 | Unpaid online orders are cancelled after 30 minutes and their stock is released (checked every 5 minutes). | `orderExpiryMinutes` = 30 | `orders` (cron) |
| BR-PAY-09 | If a payment arrives for an expired order, the payment is accepted and stock is reserved again if available; if not, the payment is refunded automatically and the team is alerted. | – | `payments` |
| BR-PAY-10 | If the customer closes the tab after paying, the order is still marked paid and the email is still sent. | – | `payments` |
| BR-PAY-11 | Test keys and live keys are never mixed: only production uses live keys. | – | configuration |

## 9. Cash on delivery (COD)

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-COD-01 | COD can be switched on or off store-wide. | `codEnabled` = on | `checkout` |
| BR-COD-02 | COD is allowed only up to an order value limit. **(to confirm)** | `codLimitPaise` = owner decides | `checkout` |
| BR-COD-03 | COD is allowed only to pincodes where the courier collects cash. | `codPincodes` = Shiprocket check | `shipping` |
| BR-COD-04 | When COD isn't allowed, the option is disabled and the reason shown; the server refuses it too (`COD_NOT_AVAILABLE`). | – | `checkout` |
| BR-COD-05 | Whether COD has an extra fee. **(to confirm)** | none today | `pricing` |
| BR-COD-06 | A COD order is created as **COD_CONFIRMED** straight away, with stock reserved and no payment step. | – | `checkout` |
| BR-COD-07 | The team confirms every COD order (call, WhatsApp, or the customer's one-tap confirm link) before packing. This sets `codConfirmedAt`. | – | `orders` |
| BR-COD-08 | Only COD orders with `codConfirmedAt` set appear in the packing queue or can be booked for shipping. | – | `orders`, `shipping` |
| BR-COD-09 | If the customer can't be reached or refuses, the order is cancelled and stock is released. | – | `orders` |
| BR-COD-10 | Support, Admin and Owner can confirm COD orders. | – | `orders` (`can()`) |
| BR-COD-11 | The courier collects the cash and pays it to the business; remittances are matched to orders (Later). | – | `shipping` |

## 10. Order statuses

| ID | Rule | Enforced in |
|---|---|---|
| BR-ORD-01 | An order is always in exactly one status: PENDING_PAYMENT, COD_CONFIRMED, PAID, PACKED, SHIPPED, DELIVERED, RTO, CANCELLED or REFUNDED. | `orders` |
| BR-ORD-02 | Only the orders service changes the status, through one function that refuses any move not in the table below (`INVALID_STATUS_CHANGE`). | `orders` |
| BR-ORD-03 | Every change (status, payment, refund, email, note, shipment) is added to the order's timeline with who did it and when. | `orders` (`OrderEvent`) |
| BR-ORD-04 | Internal notes are visible only to staff. | `orders` |

**Allowed status changes**

| From | To | When |
|---|---|---|
| (new) | PENDING_PAYMENT | Online checkout |
| (new) | COD_CONFIRMED | COD checkout |
| PENDING_PAYMENT | PAID | Signed payment webhook |
| PENDING_PAYMENT | CANCELLED | Payment never completed in 30 minutes, or cancelled |
| PAID | PACKED | Fulfilment packs it |
| COD_CONFIRMED | PACKED | Fulfilment packs it, only after `codConfirmedAt` is set |
| PAID, COD_CONFIRMED | CANCELLED | Cancelled before packing |
| PACKED | SHIPPED | Shipment booked, AWB received |
| SHIPPED | DELIVERED | Courier confirms delivery |
| SHIPPED | RTO | Parcel returned to origin |
| CANCELLED | REFUNDED | Money had been taken and is refunded |
| DELIVERED | REFUNDED | Return accepted and refunded |

## 11. Fulfilment

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-FUL-01 | The packing queue holds PAID orders and confirmed COD orders, oldest first. | – | `orders` |
| BR-FUL-02 | A packing slip is printed for every packed order. | – | `orders` |
| BR-FUL-03 | An order is SHIPPED only once it has a courier and an AWB number. Until Shiprocket is connected, staff enter the AWB by hand. | – | `shipping` |
| BR-FUL-04 | The customer gets the tracking link by email when the order ships. | – | `notifications` |
| BR-FUL-05 | Delivery and RTO updates come from the courier webhook, with a sync every 2 hours as a backup. | – | `shipping` |
| BR-FUL-06 | Only Fulfilment, Admin and Owner can pack, ship and print labels. | – | `orders` (`can()`) |

## 12. Cancellations

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-CAN-01 | A customer can cancel their own order from their account **only before it is packed**. | – | `orders` |
| BR-CAN-02 | When a prepaid order is cancelled, the full amount is refunded automatically. | – | `orders`, `payments` |
| BR-CAN-03 | Support can cancel orders before packing; Admin and Owner can cancel any order before delivery. | – | `orders` (`can()`) |
| BR-CAN-04 | Staff must give a reason for every cancellation. | – | `orders` |
| BR-CAN-05 | Cancelling releases the reserved stock and sends the cancellation email. | – | `orders` |
| BR-CAN-06 | A shipped order cannot be cancelled; it follows the return or RTO rules instead. | – | `orders` |

## 13. Refunds

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-REF-01 | Refunds can be full or partial. | – | `payments` |
| BR-REF-02 | The total refunded on an order can never be more than the amount paid. | – | `payments` |
| BR-REF-03 | Every refund needs a reason and is written to the audit log and the order timeline. | – | `payments` |
| BR-REF-04 | Online payments are refunded to the original payment method through Razorpay. The refund is complete only when Razorpay's `refund.processed` webhook arrives. | usually 5–7 business days | `payments` |
| BR-REF-05 | COD orders are refunded by bank or UPI transfer; staff record the transfer reference. | – | `payments` |
| BR-REF-06 | Only Admin and Owner can refund. Admin refunds are capped at a limit; above it, the Owner must do it. **(to confirm)** | example ₹5,000 | `payments` (`can()`) |
| BR-REF-07 | A credit note is issued for every refund. | – | `orders` (invoices) |
| BR-REF-08 | The customer gets a refund email when the refund is processed. | – | `notifications` |

## 14. Returns and RTO

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-RET-01 | Returns can be requested within the return window after delivery. | `returnWindowDays` = 30 | `orders` |
| BR-RET-02 | Whether opened products can be returned. **(to confirm)** | – | policy, `orders` |
| BR-RET-03 | Support approves or rejects each return request. | – | `orders` |
| BR-RET-04 | Returned stock is added back only after staff inspect it, with reason RETURN (or DAMAGE if it can't be resold). | – | `catalog` |
| BR-RET-05 | **RTO** (parcel returned undelivered): the order becomes RTO; stock comes back after inspection; a prepaid RTO is refunded according to the policy. | – | `orders`, `shipping` |
| BR-RET-06 | RTO rate is tracked; target is 15% or less of COD orders. | ≤ 15% | `analytics` |

## 15. Subscribe and save

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-SUB-01 | Subscription lines cost 15% less than the one-time price. | `subscribeDiscountPercent` = 15 | `pricing` |
| BR-SUB-02 | A refill is charged and shipped every 2 months. | `subscribeIntervalMonths` = 2 | `subscriptions` |
| BR-SUB-03 | The customer approves a UPI AutoPay or card mandate through Razorpay; we never store payment details. | – | `subscriptions` |
| BR-SUB-04 | Each successful charge creates a new order (source SUBSCRIPTION, status PAID) that goes through normal fulfilment. | – | `subscriptions` |
| BR-SUB-05 | The customer can pause, resume, skip the next refill or cancel from their account at any time, without contacting support. | – | `subscriptions` |
| BR-SUB-06 | A reminder email goes out 3 days before each charge. | 3 days | `notifications` |
| BR-SUB-07 | If a charge fails and Razorpay halts the subscription, the customer is emailed and the subscription is marked halted; no order is created. | – | `subscriptions` |
| BR-SUB-08 | Subscriptions are paid online only, never COD. | – | `checkout` |
| BR-SUB-09 | The subscription price is fixed when it starts; a later price change applies only after the customer is told in advance. **(proposed)** | – | `subscriptions` |

## 16. Customer accounts and login

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-ACC-01 | There are no passwords. Customers log in with a 6-digit email code or with Google. | – | `customers` (Auth.js) |
| BR-ACC-02 | A login code is valid for 10 minutes, works once, and allows 5 attempts. | 10 min, 5 tries | Auth.js |
| BR-ACC-03 | Login codes are limited to 5 requests per email per hour. | 5 / hour | API |
| BR-ACC-04 | One account per email address. Customers and staff use the same login; the role decides what they can see. | – | `customers` |
| BR-ACC-05 | Customers can see and edit their details and addresses, and set one default address. | – | `customers` |
| BR-ACC-06 | Guests can view their order through a signed link that expires after 30 days. Order numbers alone reveal nothing. | 30 days | `orders` |
| BR-ACC-07 | Customers can download their GST invoices from their account. | – | `orders` |

## 17. Reviews

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-REV-01 | Only customers who bought the product and received it can review it. | – | `content` |
| BR-REV-02 | One review per product per order. | – | `content` |
| BR-REV-03 | Reviews are shown only after Admin or Owner approve them. | – | `content` (`can()`) |
| BR-REV-04 | Reviews are never edited by staff and negative reviews are not hidden for being negative; only spam, abuse or personal data are rejected. **(proposed)** | – | `content` |
| BR-REV-05 | A review request is emailed 7 days after delivery. | 7 days | `notifications` |
| BR-REV-06 | The sample testimonials are removed before launch; only real reviews are shown. | – | content |

## 18. Emails, notifications and marketing consent

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-MSG-01 | **Service emails** (login code, order placed, shipped, delivered, cancelled, refund, subscription) are always sent. | – | `notifications` |
| BR-MSG-02 | **Marketing messages** (welcome, abandoned-checkout reminder, review request, reorder reminder) go only to customers who opted in, and each has an unsubscribe link. | – | `notifications` |
| BR-MSG-03 | Email and WhatsApp marketing opt-ins are separate and never pre-ticked. | – | `customers` |
| BR-MSG-04 | Newsletter signups need a confirmation click (double opt-in). | – | `notifications` |
| BR-MSG-05 | The order confirmation email arrives within 2 minutes. | ≤ 2 min | `jobs`, `notifications` |
| BR-MSG-06 | Emails are sent in the background; checkout never waits for an email. | – | `jobs` |
| BR-MSG-07 | A failed send is retried; after 5 failures the team is alerted. | 5 attempts | `jobs` |
| BR-MSG-08 | One abandoned-checkout reminder, 1 hour after an unpaid checkout with an email, with no discount by default. | 1 hour | `notifications` |
| BR-MSG-09 | Every email shows the sender's name, address and support contact. | – | email templates |
| BR-MSG-10 | Team alerts: new order, contact message, daily low stock, payment problems, failed jobs. | – | `notifications` |

## 19. Staff, roles and permissions

| ID | Rule | Enforced in |
|---|---|---|
| BR-STF-01 | Staff roles: **Support, Fulfilment, Admin, Owner**. Customers have the Customer role and no admin access. | `admin` |
| BR-STF-02 | Permissions are checked by the server for every action (`can(user, action)`), not only by hiding buttons. | every service |
| BR-STF-03 | Every staff action that changes data is written to the audit log: who, what, before, after, when. | `admin` (`AuditLog`) |
| BR-STF-04 | Only the Owner manages staff accounts, payment settings and the audit log. | `admin` |
| BR-STF-05 | Owner and Admin must use 2-step verification. | Auth.js |
| BR-STF-06 | A staff account is removed the day the person leaves; access is reviewed every 3 months. | process |
| BR-STF-07 | Exporting customer data (personal data) is limited to Admin and Owner. | `customers` |

**Who can do what**

| Action | Support | Fulfilment | Admin | Owner |
|---|:-:|:-:|:-:|:-:|
| View dashboard, orders, customers | ✓ | ✓ | ✓ | ✓ |
| Add notes and tags | ✓ | ✓ | ✓ | ✓ |
| Confirm COD orders | ✓ | | ✓ | ✓ |
| Pack, ship, book shipments, print slips | | ✓ | ✓ | ✓ |
| Adjust stock | | ✓ | ✓ | ✓ |
| Cancel orders | before packing | | ✓ | ✓ |
| Refund | | | up to the limit | ✓ |
| Products, prices, collections | | | ✓ | ✓ |
| Discounts | | | ✓ | ✓ |
| Content and review approval | | | ✓ | ✓ |
| Export customer data | | | ✓ | ✓ |
| Store, shipping, tax, notification settings | | | ✓ | ✓ |
| Payment settings, staff, audit log | | | | ✓ |

## 20. Tax and invoices (GST)

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-TAX-01 | The store's GSTIN is printed on every invoice. **(to confirm)** | `gstNumber` | `orders` |
| BR-TAX-02 | Every variant has a GST rate and HSN code, confirmed by the CA. **(to confirm)** | per variant | `catalog` |
| BR-TAX-03 | Delivery in the store's own state: CGST + SGST. Delivery to another state: IGST. | by delivery state | `orders` |
| BR-TAX-04 | Invoice numbers run in one unbroken sequence per financial year, with a year prefix. | – | `orders` |
| BR-TAX-05 | An invoice is issued when a prepaid order is paid, or when a COD order is delivered. | – | `orders` |
| BR-TAX-06 | Every invoice shows seller and buyer details and the place of supply. | – | `orders` |
| BR-TAX-07 | Every refund gets a credit note. | – | `orders` |
| BR-TAX-08 | Orders and invoices are kept for as long as GST law requires, even if the customer deletes their account. | – | `customers`, backups |

## 21. Privacy and personal data

| ID | Rule | Enforced in |
|---|---|---|
| BR-PRV-01 | Collect only what's needed for delivery and support: name, email, phone, address. | `checkout`, `customers` |
| BR-PRV-02 | Show a clear notice at signup and checkout of what is collected and why, with a link to the privacy policy. | pages |
| BR-PRV-03 | Customers can see and correct their data, withdraw consent (unsubscribe), and ask for deletion. | `customers` |
| BR-PRV-04 | On a deletion request the Owner anonymises the customer and keeps orders only for tax records. | `customers` |
| BR-PRV-05 | Personal data is visible only to roles that need it, and never written to logs or error reports. | every service, Sentry |
| BR-PRV-06 | A named privacy and grievance contact is shown on the site. | pages |
| BR-PRV-07 | Every service provider that handles customer data is listed in the privacy policy. | policy |

## 22. Store information, content and product claims

| ID | Rule | Enforced in |
|---|---|---|
| BR-LGL-01 | The site shows the seller's legal name, address, contact details and a grievance officer. | pages |
| BR-LGL-02 | Return, refund, exchange, delivery and cancellation policies are published and linked at checkout. | `content` |
| BR-LGL-03 | Country of origin ("Made in India") is shown on product pages. | `catalog` |
| BR-LGL-04 | Every claim ("dermatologically tested", "SPF 50 PA++++", "fades dark spots", "cruelty-free", "paraben-free") must be backed by a test report before it is published. | content review |
| BR-LGL-05 | Product copy stays cosmetic; no claims of treating a disease. | content review |
| BR-LGL-06 | Prices shown are real; "placeholder" prices are replaced before launch. | `catalog` |
| BR-LGL-07 | Policies, FAQ and the announcement bar are edited only by Admin and Owner. | `content` (`can()`) |

## 23. Abuse prevention and limits

| ID | Rule | Value | Enforced in |
|---|---|---|---|
| BR-SEC-01 | Login code requests. | 5 per email per hour | API |
| BR-SEC-02 | Contact form and newsletter. | 5 per IP per hour | API |
| BR-SEC-03 | Checkout attempts. | 20 per IP per hour | API |
| BR-SEC-04 | Coupon checks. | 30 per IP per hour | API |
| BR-SEC-05 | Login, contact and newsletter forms are protected by a bot check (Cloudflare Turnstile). | – | API |
| BR-SEC-06 | Admin image uploads accept image files only, up to a size limit. | – | `catalog` |

## 24. Changing the rules

| ID | Rule |
|---|---|
| BR-GOV-01 | Any value in a `code` setting can be changed in **Admin → Settings** by Admin or Owner (payment settings by the Owner only); the change is audit-logged and applies to new quotes and orders immediately. |
| BR-GOV-02 | A change to a rule that isn't a setting (for example who may refund) is first changed in this document, then in the code and its tests, quoting the rule ID. |
| BR-GOV-03 | Any rule that changes what customers pay or can do (shipping, returns, COD fee, subscription terms) is also updated in the published policies on the same day. |

---

## Appendix A · Settings and their defaults

| Setting | Default | Rule |
|---|---|---|
| `freeShippingFromPaise` | 99900 (₹999) | BR-SHP-02 |
| `standardShippingPaise` | 7900 (₹79) | BR-SHP-01 |
| `expressShippingPaise` | 14900 (₹149) | BR-SHP-03 |
| `codEnabled` | true | BR-COD-01 |
| `codLimitPaise` | owner decides | BR-COD-02 |
| `codPincodes` | Shiprocket check | BR-COD-03 |
| `subscribeDiscountPercent` | 15 | BR-SUB-01 |
| `subscribeIntervalMonths` | 2 | BR-SUB-02 |
| `orderExpiryMinutes` | 30 | BR-PAY-08 |
| `maxQtyPerLine` | 9 | BR-CRT-03 |
| `returnWindowDays` | 30 | BR-RET-01 |
| `storeName`, `storeAddress`, `gstNumber`, `supportEmail`, `emailFrom` | owner provides | BR-TAX-01, BR-MSG-09 |
| `announcement` | – | BR-LGL-07 |

## Appendix B · Decisions the owner still needs to make

| # | Decision | Rules affected |
|---|---|---|
| 1 | Final prices and sizes, and whether more variants are planned | BR-CAT-02 |
| 2 | COD order-value limit | BR-COD-02 |
| 3 | Whether COD has a fee | BR-COD-05 |
| 4 | GSTIN, GST rates and HSN codes (with the CA) | BR-TAX-01, BR-TAX-02 |
| 5 | Whether opened products can be returned | BR-RET-02 |
| 6 | Refund limit for Admin staff | BR-REF-06 |
| 7 | Approve or change the **(proposed)** rules: BR-DSC-05, BR-DSC-12, BR-SUB-09, BR-REV-04 | those rules |
| 8 | Email sender domain and support contact | BR-MSG-09 |
| 9 | Test reports for every product claim | BR-LGL-04 |
