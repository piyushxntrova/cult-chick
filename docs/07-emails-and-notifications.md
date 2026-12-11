# 07 · Emails and notifications

Every message is sent through the `Job` queue (type `email.<template>`) and recorded as an `OrderEvent` (type `EMAIL`) when it belongs to an order. Templates use React Email, styled like the site (black and aqua, Cormorant headings, Manrope body).

## 1. Customer emails

| Template | Trigger | Content | Phase |
|---|---|---|---|
| `login-code` | Login requested | 6-digit code, valid 10 min, "didn't ask? ignore" | MVP |
| `order-placed` | Order PAID, or COD order created | Order number, items, money breakdown, address, delivery estimate, link to the order page | MVP |
| `cod-confirm` | COD order created | "We'll call to confirm", with a one-tap "Confirm my order" link that sets `codConfirmedAt` | Launch |
| `order-shipped` | Order SHIPPED | Courier, AWB, tracking link | MVP (manual AWB) / Launch (Shiprocket) |
| `order-delivered` | Order DELIVERED | How to use the routine, link to leave a review | Launch |
| `order-cancelled` | Order CANCELLED | Reason, refund note if prepaid | MVP |
| `refund-processed` | `refund.processed` webhook | Amount, method, usual 5–7 business days | Launch |
| `abandoned-checkout` | 1 h after an unpaid checkout with email | Bag items, link back, no discount by default | Launch |
| `review-request` | 7 days after delivery | Stars link per product | Launch |
| `subscription-started` / `-charged` / `-paused` / `-cancelled` | Razorpay subscription webhooks | Next date, manage link | Launch |
| `newsletter-confirm` | Newsletter signup | Confirm link (double opt-in) | MVP |
| `welcome` | Newsletter confirmed | Brand story, the 3-step routine, `WELCOME10` | Launch |
| `reorder-reminder` | 45–60 days after delivery, not subscribed | "Running low?", one-tap reorder | Later |

## 2. Team notifications

| Notification | Channel | Trigger |
|---|---|---|
| New order | Email to `supportEmail` (Slack or WhatsApp later) | Order PAID or COD created |
| Contact message | Email | Contact form |
| Low stock | Daily email | Variant under `lowAt` |
| Payment problem | Email + Sentry | Paid order with no stock, webhook signature failures, refund failures |
| Job failed 5 times | Email + Sentry | `Job.attempts` reaches 5 |

## 3. Rules

- **Service vs marketing:** order, shipping, refund and login emails are service emails and always sent. Welcome, abandoned-checkout reminders, review requests and reorder reminders count as marketing. They go only to customers with `acceptsEmail` or a confirmed newsletter subscription, and each one has an unsubscribe link. Confirm your abandoned-checkout approach with your policy and your lawyer.
- **Contact details:** every email shows the sender's name, address and support contact.
- **Order links:** links to an order page for guests carry a signed token that expires after 30 days.
- **Copy:** text lives in the templates, with editable subject lines and intro text in **Admin → Settings → Notifications** (Launch).
- **WhatsApp (Later):** order placed, shipped and out for delivery, plus a COD confirmation with buttons. This uses approved WhatsApp templates through Interakt or Gupshup.
