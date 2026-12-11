# 10 · Testing

**Tools:**
- **Vitest:** unit and service tests.
- **A real MySQL test database:** used by integration tests and reset for each run.
- **Playwright:** end-to-end tests in a browser.
- **Razorpay test mode:** for payment tests.

## 1. What gets tested and how much

| Layer | Tool | Focus | Target |
|---|---|---|---|
| Pure logic: money, coupons, shipping, order states, bundle stock | Vitest unit tests | Every rule and edge case | ~100% of `pricing`, `promotions`, `orders.transition` |
| Services with the database | Vitest + test MySQL | Transactions, stock reservation, webhook idempotency | Every service that writes |
| API routes | Vitest calling the route handlers | Validation errors, auth and roles, error codes | Every route |
| Whole journeys | Playwright | Checkout, COD, account, admin order flow | The flows listed below |
| Manual | Checklist before each release | Real phone, real UPI test, emails look right | Each release |

## 2. Must-have test cases

### Pricing and checkout
- [ ] Subtotal of mixed lines, including subscribe lines at 15% off and rounding to the paisa.
- [ ] Free standard shipping at exactly ₹999 after discount, and not at ₹998.
- [ ] Express is always ₹149 unless a FREE_SHIPPING coupon applies.
- [ ] Coupons:
  - percent;
  - flat (never below ₹0);
  - free shipping;
  - minimum not met;
  - expired;
  - not started;
  - maxUses reached;
  - perUser reached for the same email.
- [ ] A `PUNCH*` code works once per email.
- [ ] A browser total that doesn't match gives `409 PRICE_CHANGED`, and the order is not created.
- [ ] Two shoppers buying the last item at the same moment: exactly one succeeds, and the other gets `OUT_OF_STOCK`.
- [ ] Ritual set availability = the minimum of its items; selling one reserves one of each.
- [ ] Unpaid order past `expiresAt`: CANCELLED, stock released.

### Payments
- [ ] Valid signature → PAID; a tampered signature → 400 and the order stays unpaid.
- [ ] Webhook sent twice → processed once.
- [ ] Webhook before `/verify` and after `/verify`: both end in PAID.
- [ ] Customer closes the tab after paying → still PAID from the webhook, and the email goes out.
- [ ] Payment captured after expiry → stock re-reserved, or an automatic refund plus a staff alert.
- [ ] Full and partial refunds update `Refund`, `OrderEvent` and the status.

### Orders and admin
- [ ] Allowed status moves pass; disallowed ones (e.g. DELIVERED → PAID) give `INVALID_STATUS_CHANGE`.
- [ ] A COD order only appears in "To pack" after `codConfirmedAt`.
- [ ] Each role can do exactly what the matrix in [05-admin-panel.md](05-admin-panel.md) allows, and gets 403 otherwise.
- [ ] Every admin write creates an `AuditLog` row.
- [ ] A stock adjustment without a reason is rejected.

### Accounts
- [ ] Login code expires after 10 minutes and works once; too many attempts are rate-limited.
- [ ] A guest bag merges into the account bag on login, with quantities capped at 9.
- [ ] Guest orders are linked to the account with the same email.
- [ ] A customer can cancel only before PACKED.

## 3. End-to-end journeys (Playwright, run in CI against a preview)

1. **Prepaid:** home → product → add (trolley animation) → bag → checkout → Razorpay test success → order page → order shows PAID in the admin.
2. **COD:** checkout with COD → order COD_CONFIRMED → staff confirms → pack → ship.
3. **Failed payment:** Razorpay test failure → retry → success.
4. **Coupon:** apply `WELCOME10` → total updates → pay.
5. **Account:** log in with a code (read from the test mailbox or a stubbed sender) → see orders → cancel an unpacked order.
6. **Admin:** log in as FULFILMENT → can pack and ship, cannot refund.
7. **Mobile:** journey 1 at 375 × 812.

## 4. Test data

- The test database is reset with `prisma migrate reset --force` and seeded with the same products as production, plus test users for each role.
- Never use production data in tests. Use fake names and addresses (e.g. `test+1@example.com`, pincode `110001`).

## 5. Before each release (manual)

- [ ] A real phone (Android Chrome and iOS Safari): browse, bag, checkout in test mode.
- [ ] Emails render in Gmail (web and app) and Outlook.
- [ ] Lighthouse mobile check on the home and product pages: performance at least 85, accessibility at least 95.
- [ ] Reduced-motion setting: the animations turn into simple fades.
