# 05 · Admin panel

Lives at `/admin` in the same Next.js app, for staff only. The layout is modelled on the Shopify admin: a left sidebar, a list on each page, and a detail view. Phase tags: **MVP / Launch / Later**.

---

## 1. Navigation

```
Home
Orders            ▸ All orders · Abandoned checkouts (Launch) · Drafts (Later)
Products          ▸ All products · Collections (Launch) · Inventory
Customers
Discounts         (Launch)
Content           ▸ FAQ · Policies · Banner · Home blocks · Reviews (Launch) · Blog (Later)
Analytics         (Launch, MVP shows on Home)
Settings          ▸ Store · Payments · Shipping · Taxes · Notifications · Staff · Subscriptions
```

## 2. Roles and permissions

| Action | Support | Fulfilment | Admin | Owner |
|---|:-:|:-:|:-:|:-:|
| View dashboard | ✓ | ✓ | ✓ | ✓ |
| View orders and customers | ✓ | ✓ | ✓ | ✓ |
| Add notes, tags | ✓ | ✓ | ✓ | ✓ |
| Confirm COD orders | ✓ | | ✓ | ✓ |
| Mark packed / shipped, book shipments, print slips | | ✓ | ✓ | ✓ |
| Adjust stock | | ✓ | ✓ | ✓ |
| Cancel orders | ✓ (before packing) | | ✓ | ✓ |
| Refund | | | ✓ (up to a limit, e.g. ₹5,000) | ✓ |
| Products, prices, collections | | | ✓ | ✓ |
| Discounts | | | ✓ | ✓ |
| Content and review moderation | | | ✓ | ✓ |
| Export customers (personal data) | | | ✓ | ✓ |
| Store, shipping, tax and notification settings | | | ✓ | ✓ |
| Payment settings, staff accounts, audit log | | | | ✓ |

The check happens in the service layer through `can(user, "order.refund")`, never only by hiding buttons.

---

## 3. Screens

### Home (MVP)
- **Cards for today and the last 7 days:** sales, orders, average order value, COD vs prepaid.
- **Queues:**
  - **To confirm:** COD orders without a confirmation.
  - **To pack:** paid or confirmed orders, not yet packed.
  - **To ship:** packed orders, not yet shipped.
  - **Low stock.**
- **Recent orders:** a list of the latest orders.

### Orders: list (MVP)
- **Columns:** number, date, customer, total, payment (Paid / COD / Pending / Refunded), fulfilment status, items count, tags.
- **Filters:**
  - status;
  - payment method;
  - date range;
  - COD confirmed or not;
  - has a coupon;
  - tag (Launch).
- **Search:** order number, email, phone, AWB.
- **Bulk actions:** print packing slips, mark packed, book shipments (Launch), export CSV (Launch).

### Orders: detail (MVP)
- **Header:** number, status badges, actions (Confirm COD, Mark packed, Book shipment, Mark delivered, Cancel, Refund).
- **Content:**
  - **Items:** image, name, size, quantity, price, and a "Subscribe" badge on subscription lines.
  - **Money breakdown:** subtotal, discount (code), shipping (method), GST portion, total.
  - **Customer:** contact details, ship address, link to the customer.
  - **Payment:** Razorpay ids, method (UPI or card), status.
  - **Shipment:** courier, AWB, tracking link, status.
- **Timeline:** every `OrderEvent`, plus a note box.
- **Refund dialog (Launch):** choose lines or an amount, give a reason, choose to restock or not. Shows the maximum refundable amount.

### Abandoned checkouts (Launch)
- List of email, bag value, time and reminder status. Opening one shows the items and lets staff resend the reminder.

### Products (MVP)
- **List:** image, name, status, stock (available / reserved), price, collections.
- **Edit form:**
  - **Basics:** name, short name, slug, step, category, description.
  - **Media:** images (upload to Cloudinary, drag to reorder).
  - **Details (Launch):** ingredients, how to use, skin types, key actives.
  - **SEO:** title and description.
  - **Variants:** size, SKU, price, compare-at price, GST rate, HSN code, active.
  - **Bundle:** for bundle products only, pick the items and quantities. Available stock is calculated and shown.
  - **Status:** Draft, Active or Archived.
- **Preview** link to the storefront page.

### Inventory (MVP; history at Launch)
- One row per variant with on hand, reserved, available and low-stock level.
- **Adjust:** a + or − amount and a required reason (Restock, Damage, Correction, Return). History shows who, when and why.

### Collections (Launch)
- Name, slug, description, products in order (drag to sort).

### Customers (MVP)
- **List:** name, email, phone, orders, total spent, last order, marketing consent, tags.
- **Detail:** orders, addresses, subscriptions, reviews, notes, tags.
- **Actions:** send a login link; anonymise on request (Owner only, keeps orders for tax).

### Discounts (Launch)
- **List:** code, type, value, uses / limit, active dates, status, source (manual or game).
- **Form:**
  - code, or "automatic";
  - type and value;
  - minimum order;
  - eligible products (rules);
  - total uses and per-customer limit;
  - start and end dates;
  - active toggle.
- Shows the number of redemptions and the revenue they brought.

### Content (Launch)
- **Editors:** FAQ (question/answer list), policies (rich text), announcement bar (text, link, on/off, dates), home blocks.
- **Behaviour:** each block has Draft/Published states and a "last edited by" line.
- **Reviews:** approve or hide, reply (Later); verified-buyer badge is automatic.

### Analytics (MVP on Home; full page at Launch)
- Sales and orders over time, average order value, top products.
- Funnel: visits → added to bag → started checkout → paid. Visits come from analytics events; the other steps come from the database.
- COD vs prepaid share, RTO rate, discount usage, subscription count and revenue.
- Date range picker and CSV export.

### Settings
| Page | Fields | Phase |
|---|---|---|
| Store | Name, support email and phone, address, GST number, logo for invoices | MVP |
| Payments | Razorpay mode (test / live) shown read-only (keys stay in `.env`), COD on/off, COD limit | MVP |
| Shipping | Free-shipping threshold, standard and express prices and delivery times, pickup address, COD pincode rule | MVP |
| Taxes | Default GST rate, invoice prefix and numbering | Launch |
| Notifications | Email templates (order placed, COD confirmed, shipped, delivered, cancelled, refunded, abandoned checkout), sender name | MVP (templates editable at Launch) |
| Staff | Invite by email, role, remove; last login | Launch |
| Subscriptions | Discount %, interval, allowed skips | Launch |
| Audit log | Filter by staff member, action, date | Launch |

---

## 4. Design notes

- **Look:** the same fonts and colours as the storefront (black, aqua), but denser: tables, compact rows, keyboard shortcuts (`/` to search, `j`/`k` to move).
- **Phones:** works on a phone for quick actions such as confirming COD and looking up an order. Packing and settings are meant for desktop.
- **Destructive actions** (refund, cancel, archive) ask for confirmation and show what will happen, for example "Refund ₹899 to UPI, cannot be undone".
- **Every list** has empty states, loading skeletons and pagination of 50 rows per page.
- **Components:** v0 or shadcn/ui can speed up the admin screens. The storefront keeps its own design.
