# 03 · Database

**Engine:** MySQL 8 · **ORM:** Prisma · **Schema:** [schema.draft.prisma](schema.draft.prisma) (becomes `prisma/schema.prisma` in the app)
Diagram of the relations: [architecture.md §4](architecture.md#4-data-model).

---

## 1. Conventions

| Rule | Why |
|---|---|
| IDs are `cuid()` strings | Safe to show in URLs, no guessable counting; human-facing numbers use `Order.number` (`CC-10001`) |
| Money is `Int` in **paise** with a `currency` field | No rounding errors; multi-currency possible later |
| Every table has `createdAt`; editable tables have `updatedAt` | Auditing and sorting |
| Products, coupons, users are **archived** (`status` / `deletedAt`), never deleted | Old orders always point at real records |
| Orders **copy** names, sizes, prices, GST and the address (snapshot) | Editing a product never changes a past order or invoice |
| Status fields are enums; changes go through one service function | Impossible states can't be written by accident |
| Flexible data (`images`, `details`, `rules`, `body`) is JSON, validated with zod | Avoids dozens of tiny tables for content that only the app reads |

## 2. Tables by area

### Customers
| Table | Purpose | Key fields |
|---|---|---|
| `User` | Customers **and** staff (role decides) | `email` unique, `role` (CUSTOMER/SUPPORT/FULFILMENT/ADMIN/OWNER), consent flags, `tags`, staff `note` |
| `Address` | Saved addresses | `pincode` (6 digits), `isDefault` |
| Auth.js tables | `Account`, `Session`, `VerificationToken` | Added from the Auth.js Prisma adapter when the app is created |

### Catalogue and stock
| Table | Purpose | Key fields |
|---|---|---|
| `Product` | What is sold | `slug` (cleanser/serum/spf/ritual), `kind` SINGLE/BUNDLE, `status` DRAFT/ACTIVE/ARCHIVED, `details` JSON (ingredients, how to use, skin types), SEO fields |
| `Variant` | The buyable item (size) | `sku`, `pricePaise`, `comparePaise`, `gstRate`, `hsnCode` |
| `BundleItem` | What's inside a bundle | Ritual set → 1 × cleanser, serum, spf variant |
| `Collection`, `ProductCollection` | Groups for the shop page | Cleanse / Treat / Protect / Sets, with `position` |
| `Location` | Warehouse | One default row today |
| `Inventory` | Stock per variant per location | `onHand`, `reserved`, `lowAt`; **available = onHand − reserved** |
| `InventoryAdjustment` | History of every stock change | `change` (+/−), `reason` RESTOCK/SALE/RETURN/DAMAGE/CORRECTION, `actorId` |

**Bundle stock:** a bundle has no inventory of its own. Available Ritual sets = the minimum of (available ÷ qty) across its items. Selling one reserves one of each item.

### Bag and checkout
| Table | Purpose | Key fields |
|---|---|---|
| `Cart` | One per logged-in user, or guest (id in cookie) | `userId` nullable, `couponCode` |
| `CartItem` | Lines in the bag | `qty` (max 9), `subscribe` flag; unique per cart + variant + subscribe |
| `AbandonedCheckout` | Email given, never paid | `items` JSON, `remindedAt`, `recoveredAt` |

### Orders, payments, shipping
| Table | Purpose | Key fields |
|---|---|---|
| `Order` | The purchase | `number`, `status`, `method` RAZORPAY/COD, money breakdown, `shippingMethod`, `shipAddress` snapshot, `source` WEB/DRAFT/SUBSCRIPTION, `codConfirmedAt`, `utm`, `expiresAt` |
| `OrderItem` | Lines, copied at purchase | `name`, `size`, `unitPaise`, `gstRate`, `hsnCode`, `qty`, `subscribe` |
| `OrderEvent` | Timeline | `type` STATUS/PAYMENT/REFUND/EMAIL/NOTE/SHIPMENT, `message`, `actorId` |
| `Payment` | Each Razorpay attempt | `razorpayOrderId`, `razorpayPaymentId`, `status`, `methodDetail` (upi/card…) |
| `Refund` | Money returned | `razorpayRefundId`, `amountPaise`, `reason` |
| `Shipment` | Shiprocket booking | `courier`, `awb`, `trackUrl`, `status` |
| `WebhookEvent` | De-duplicates webhooks | provider event id as primary key |

**Order money formula** (all in paise, computed only on the server):

```
subtotal  = Σ unitPaise × qty            (subscribe lines use price × (100 − subscribeDiscountPercent) / 100, rounded to the paisa)
discount  = coupon result (never more than subtotal)
shipping  = STANDARD: 0 if (subtotal − discount) ≥ freeShippingFromPaise else standardShippingPaise
            EXPRESS:  expressShippingPaise          (FREE_SHIPPING coupon sets it to 0)
total     = subtotal − discount + shipping
tax       = GST included in the prices; stored per line for the invoice (taxPaise = Σ line GST portion)
```

GST treatment (inclusive pricing, CGST+SGST vs IGST by state) must be confirmed with the business's CA before launch.

### Promotions
| Table | Purpose | Key fields |
|---|---|---|
| `Coupon` | Codes and automatic discounts | `code`, `type` PERCENT/FLAT/FREE_SHIPPING/BUY_X_GET_Y, `value`, `minPaise`, `maxUses`, `perUser`, dates, `automatic`, `rules` JSON, `source` |
| `CouponRedemption` | One per order that used a coupon | `email`, `orderId` unique |

### Subscriptions
| Table | Purpose | Key fields |
|---|---|---|
| `Subscription` | Subscribe & save refills | `razorpaySubscriptionId`, `variantId`, `qty`, `intervalMonths` (2), `status`, `nextChargeAt` |

### Content, marketing, system
| Table | Purpose |
|---|---|
| `Review` | Product reviews; `verified` (bought it) and `approved` (shown) |
| `NewsletterSubscriber` | Double opt-in list |
| `ContactMessage` | Contact form inbox |
| `ContentBlock` | FAQ, policies, banner, home blocks, later blog posts (`key` unique, `published`) |
| `Setting` | Key → JSON value, edited in admin |
| `Job` | Background work queue |
| `AuditLog` | Every staff action |

## 3. Settings keys (seeded defaults)

| Key | Default | Meaning |
|---|---|---|
| `freeShippingFromPaise` | 99900 | Standard shipping free from ₹999 |
| `standardShippingPaise` | 7900 | ₹79 |
| `expressShippingPaise` | 14900 | ₹149 |
| `codEnabled` | true | |
| `codLimitPaise` | *owner to decide* | Above this, COD hidden |
| `codPincodes` | `"shiprocket"` | Check COD availability with Shiprocket, or a list |
| `subscribeDiscountPercent` | 15 | |
| `subscribeIntervalMonths` | 2 | |
| `orderExpiryMinutes` | 30 | Unpaid online orders cancelled after this |
| `maxQtyPerLine` | 9 | |
| `returnWindowDays` | 30 | Shown in policies and used by return requests |
| `storeName`, `storeAddress`, `gstNumber`, `supportEmail`, `emailFrom` | – | Invoices and emails |
| `announcement` | – | Text of the top banner (or a `ContentBlock`) |

## 4. Seed data (`prisma/seed.ts`)

- 1 `Location` ("Main warehouse", default).
- 4 products / variants from the table in [01-product-requirements.md §4](01-product-requirements.md#4-catalogue-at-launch), images from the current `img/` folder, Ritual set as a BUNDLE of the three.
- Collections: cleanse, treat, protect, sets.
- Coupons: `WELCOME10` (10%), `PUNCH20`/`PUNCH25`/`PUNCH30` (source `fill-the-sheet`, one use per email).
- Settings defaults above.
- One OWNER user (email from `.env` `SEED_OWNER_EMAIL`).

## 5. Indexes and performance

Already in the draft: orders by `userId` and by `(status, createdAt)`, events by `(orderId, createdAt)`, inventory history by `(variantId, createdAt)`, jobs by `(doneAt, runAt)`, abandoned checkouts by `email` and `createdAt`. Add more only when a slow query shows up in monitoring.

## 6. Migrations and data safety

- Every schema change: `npx prisma migrate dev --name <what-changed>` locally → commit the migration → `npx prisma migrate deploy` in production (never `db push` in production).
- Destructive changes (dropping a column) happen in two releases: stop using it, then drop it.
- Daily automated backups with 14-day retention; a restore is tested once a month (see [09-deployment-and-operations.md](09-deployment-and-operations.md)).
- Personal data (name, phone, address) is only read by roles that need it; account deletion requests anonymise the `User` and keep orders for tax records.
