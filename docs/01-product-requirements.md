# 01 · Product requirements (PRD)

**Product:** cultchick online store and admin panel
**Stack:** Next.js · MySQL · Prisma · Razorpay (see [architecture.md](architecture.md))
**Status:** draft for review. Nothing is built yet.

---

## 1. Why we are building this

The current cultchick site is a static front end. The bag, coupons, account and checkout only live in the visitor's browser, and no order, payment or email ever reaches the business. This project turns it into a real store:

- customers can pay (UPI, cards, netbanking, wallets via Razorpay, or cash on delivery) and get their order;
- the team can run the business from an admin panel (orders, stock, customers, discounts, shipping) without touching code;
- the system is built so it keeps working as the catalogue, team and order volume grow.

## 2. Goals and success measures

| Goal | How we measure it | Target for the first 3 months after launch |
|---|---|---|
| Take real orders reliably | Paid orders that reach the admin with the correct amount | 100%, no lost or wrong-amount orders |
| Fast, smooth checkout | Checkout → paid conversion | ≥ 60% of started checkouts |
| Reduce COD risk | Share of COD orders returned to origin (RTO) | ≤ 15% |
| Repeat customers | Customers with 2+ orders, active subscriptions | Tracked from day one |
| Team can self-serve | Changes (stock, price, discount, order status) made without a developer | All of them |
| Site stays fast | Largest Contentful Paint on mobile 4G | < 2.5 s |

## 3. Who uses it

| User | What they need |
|---|---|
| **Shopper** (mostly mobile, India) | Understand the 3-step routine, pick products, pay in a familiar way (UPI first), track the parcel |
| **Returning customer** | Reorder quickly, manage a subscription, see past orders and invoices |
| **Owner** | Sales overview, all settings, staff accounts, payouts and refunds |
| **Admin** | Products, prices, discounts, content, customers |
| **Fulfilment staff** | See orders to pack, print slips, book shipments, adjust stock |
| **Support staff** | Look up orders and customers, add notes, confirm COD orders, raise cancellations |

## 4. Catalogue at launch

| Slug | Product | Size | Price | Compare-at |
|---|---|---|---|---|
| `cleanser` | Acne Control Gentle Cleanser | 100 ml | ₹549 | – |
| `serum` | Anti Pigmentation Serum (3% tranexamic acid) | 30 ml | ₹899 | – |
| `spf` | Sunscreen SPF 50 PA++++ | 50 ml | ₹699 | – |
| `ritual` | The Complete Ritual (bundle of the three) | set | ₹1,899 | ₹2,147 |

Prices are placeholders until the client confirms them (the site says so today).

## 5. Business rules

| Rule | Value today | Where it lives |
|---|---|---|
| Standard shipping | ₹79, free when the subtotal is ₹999 or more, 3–5 business days | `Setting` |
| Express shipping | ₹149, 1–2 business days | `Setting` |
| Subscribe & save | 15% off, refill every 2 months, skip / pause / cancel anytime | `Setting`, `Subscription` |
| Welcome code | `WELCOME10` = 10% off | `Coupon` |
| "Fill the sheet" game codes | `PUNCH20` / `PUNCH25` / `PUNCH30` = 20 / 25 / 30% off | `Coupon` (source `fill-the-sheet`) |
| Cash on delivery | On, with an order-value limit (to be set by the owner) and pincode check | `Setting` |
| Currency | INR only; money stored in paise | all money fields |
| Unpaid online orders | Stock released after 30 minutes | `Order.expiresAt`, `Job` |

All values are editable in **Admin → Settings**, never hard-coded.

## 6. Scope by phase

The full feature map, section by section like the Shopify admin, is in [architecture.md §7](architecture.md#7-feature-map-modelled-on-the-shopify-admin). Summary:

**MVP: can take real orders**
- Storefront: catalogue from the database, server bag, checkout with Razorpay and COD, confirmation page and email, account (email OTP / Google), contact and newsletter saved.
- Admin: dashboard, orders (list, detail, timeline, status changes, packing slip), products and stock, customers, settings.

**Launch: before going public**
- Staff roles and audit log, discounts, Shiprocket shipping and tracking, refunds and RTO, GST invoices, subscriptions, reviews, editable content (FAQ, policies, banner), abandoned-checkout emails, analytics.

**Later: growth**
- Automations (welcome, reorder reminder, win-back), WhatsApp, segments, blog, wishlist, loyalty and referrals, marketplace and ads feeds.

**Out of scope:** in-store POS, multiple currencies, B2B pricing, multi-warehouse transfers.

## 7. User stories (MVP and Launch)

Format: *As a … I want … so that …* · **Acceptance** = how we know it's done.

### Shopping
1. **As a shopper I want to add products to my bag and keep them when I come back**, so I don't lose my choices.
   **Acceptance:** bag survives reload and a new visit on the same device; when I log in, my guest bag merges into my account bag.
2. **As a shopper I want to see the exact total before paying**, including shipping and discounts.
   **Acceptance:** total shown = the amount charged by Razorpay, to the paisa; free shipping appears at ₹999.
3. **As a shopper I want to pay by UPI, card, netbanking or COD.**
   **Acceptance:** Razorpay popup opens with the right amount; COD hidden when over the limit or the pincode doesn't allow it.
4. **As a shopper I want an order confirmation** on screen and by email.
   **Acceptance:** page shows order number and items; email arrives within 2 minutes.
5. **As a shopper I want to track my parcel.**
   **Acceptance:** order page shows courier, AWB and status from Shiprocket.
6. **As a shopper I want to use a discount code.**
   **Acceptance:** valid codes apply with a clear saving; expired / used / below-minimum codes show why they failed.

### Account
7. **As a customer I want to log in without a password** (email OTP or Google).
8. **As a customer I want to see my orders, addresses and invoices.**
9. **As a subscriber I want to skip, pause or cancel my refill** without contacting support.
10. **As a customer I want to cancel an order before it ships** and get my money back automatically.

### Running the store
11. **As fulfilment staff I want a list of orders to pack** with packing slips, and to mark them shipped.
12. **As support I want to confirm COD orders** before they ship, and leave notes on orders and customers.
13. **As an admin I want to change prices, stock and product details** and see who changed what.
14. **As an admin I want to create discount codes** with limits and dates.
15. **As the owner I want a dashboard** of sales, orders, average order value, COD vs prepaid, RTO rate, top products.
16. **As the owner I want to add staff with limited access**, and see a log of their actions.
17. **As the owner I want to refund an order** fully or partly, and have it reflected in Razorpay and the order timeline.
18. **As an admin I want to edit the FAQ, policies and announcement bar** without a developer.

## 8. Non-functional requirements

- **Performance:** product and shop pages statically generated or cached; LCP < 2.5 s on mobile; API p95 < 500 ms.
- **Reliability:** a payment is never lost: the webhook path works even if the customer closes the tab. Daily database backups, restore tested.
- **Security:** see [08-security-and-compliance.md](08-security-and-compliance.md). No card data touches our servers.
- **Accessibility:** WCAG 2.1 AA for the storefront (keyboard use, contrast, labels, reduced motion — the current animations already respect it).
- **Mobile first:** every screen works from 320 px wide.
- **SEO:** server-rendered pages, metadata, sitemap, product structured data.
- **Maintainability:** one module per business area, typed end to end (TypeScript + Prisma + zod), tests on money and order logic.

## 9. Open questions for the owner

1. Final prices, sizes and whether more variants (e.g. travel sizes) are planned.
2. COD order-value limit, and whether COD has a fee.
3. GST registration number, rates and HSN codes per product (confirm with your CA).
4. Return / refund policy: window (site says 30 days), opened products accepted or not.
5. Courier: Shiprocket confirmed? Pickup address?
6. Who are the staff at launch, and which role each needs?
7. Email sender domain (e.g. `orders@cultchick.in`).
8. Real reviews and photos to replace the sample testimonials.
