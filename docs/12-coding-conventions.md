# 12 · Coding conventions (for you and for AI tools)

When the Next.js project is created, copy the **"Rules for AI assistants"** section into a `CLAUDE.md` at the project root, so Claude Code follows it automatically. Cursor and Copilot can use the same text in their rules files.

## 1. Language and tools
- TypeScript in `strict` mode everywhere; no `any` without a comment explaining why.
- ESLint (Next.js config) and Prettier. Run `npm run lint` and `npm run typecheck` before every commit.
- zod for every input that crosses a boundary (request bodies, query strings, webhook payloads, JSON columns, environment variables).

## 2. Structure
```
app/                     routes and pages only: thin
src/modules/<area>/      service.ts (business rules), schema.ts (zod), types.ts, *.test.ts
src/lib/                 db, auth, money, and vendor wrappers (razorpay, email, shiprocket, images)
prisma/                  schema, migrations, seed
docs/                    these documents; update them when behaviour changes
```
- Routes and server actions: validate → check auth/role → call **one** service function → return. No Prisma calls in `app/`.
- Services never read cookies or headers and never return `Response` objects. They take plain arguments (including the acting user) and return data or throw an `AppError(code, message, details)`.
- One module never imports another module's Prisma queries; it calls that module's service.

## 3. Naming
| Thing | Style | Example |
|---|---|---|
| Files | kebab-case | `order-events.ts` |
| React components | PascalCase | `OrderTimeline.tsx` |
| Functions, variables | camelCase, verbs for functions | `reserveStock()`, `createOrder()` |
| Money variables | end in `Paise` | `totalPaise` |
| Database models | PascalCase singular | `OrderItem` |
| Enum values | UPPER_SNAKE | `PENDING_PAYMENT` |
| Error codes | UPPER_SNAKE | `OUT_OF_STOCK` |
| Settings keys | camelCase | `freeShippingFromPaise` |

## 4. Money, time and data
- Money is integers in paise, only. Format with `formatINR(paise)` from `src/lib/money.ts`. Never use `parseFloat` on money.
- Times are stored in UTC and shown in IST (`Asia/Kolkata`).
- Order status changes only through `orders.transition()`. Stock changes only through the inventory service, which writes an `InventoryAdjustment`.
- Anything that writes more than one table runs in `prisma.$transaction`.
- Slow or external work (email, Shiprocket, WhatsApp) goes through the `Job` queue, not inline in a request.

## 5. Git
- Branches: `feat/checkout-quote`, `fix/coupon-expiry`, `docs/api`.
- Commits: short imperative summary (`Add checkout quote endpoint`), one logical change each.
- Every pull request: what changed, how it was tested, screenshots for UI, docs updated if behaviour changed.
- Never commit `.env` or real customer data.

## 6. Rules for AI assistants (copy into `CLAUDE.md`)

```markdown
# cultchick — rules for AI assistants

Read docs/architecture.md and the doc for the area you touch (docs/03-database.md, docs/04-api.md, docs/05-admin-panel.md) before changing code.

- Stack: Next.js App Router + TypeScript (strict) + Prisma + MySQL + Razorpay + Auth.js + Resend.
- Layers: app/ routes are thin → src/modules/<area>/service.ts holds business rules → Prisma via src/lib/db.ts. No Prisma in app/.
- Money: integers in paise only, variables end in `Paise`. The server computes every total; never trust amounts from the browser.
- Payments: verify Razorpay signatures on /verify and webhooks (raw body); de-duplicate webhooks with WebhookEvent; webhook is the source of truth.
- Order status changes only via orders.transition(); stock only via the inventory service (writes InventoryAdjustment). Multi-table writes use prisma.$transaction.
- Validate every input with zod (src/modules/<area>/schema.ts). Errors: throw AppError(CODE, message, details) → JSON { error: { code, message, details } }.
- Admin actions: check can(user, "<permission>") in the service and write an AuditLog row.
- Emails and external calls go through the Job queue.
- Archive, never hard-delete, products/coupons/users.
- Keep the storefront's existing design and animations (js/depot.js trolley/van, fly-to-bag, dot footer) when converting pages.
- Add or update tests for any change to pricing, coupons, orders, payments or permissions. Run lint, typecheck and tests before finishing.
- Update the matching file in docs/ when behaviour changes.
```

## 7. Using AI tools well on this project
1. **Plan first:** in Claude Code, start each module in plan mode, pointing at the relevant docs; agree the plan, then build.
2. **Build in small steps:** one endpoint or one screen at a time, with its tests, then commit.
3. **Ask it to explain:** you're learning, so have it walk through each new file and the reason for each rule.
4. **Review money and security code yourself** (pricing, webhooks, roles) line by line, or with a second AI review, before merging.
5. **Keep the docs current:** the docs are what makes the AI's answers accurate, so update them with every change.
