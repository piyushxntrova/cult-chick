# 09 · Deployment and operations

## 1. Environments

| Environment | URL | Database | Razorpay | Used for |
|---|---|---|---|---|
| Local | `http://localhost:3000` | Local MySQL in Docker | Test keys | Building and testing |
| Preview | Vercel preview URL, one per pull request | Shared *staging* database | Test keys | Reviewing changes before merging |
| Staging | `staging.cultchick.in` (optional) | Staging database | Test keys | Final checks, Razorpay website review |
| Production | `cultchick.in` | Production database | Live keys | Real customers |

Local MySQL:

```powershell
docker run --name cultchick-db -e MYSQL_ROOT_PASSWORD=dev -e MYSQL_DATABASE=cultchick -p 3306:3306 -d mysql:8
```

## 2. Hosting

| Piece | Choice | Notes |
|---|---|---|
| App | **Vercel** | Built for Next.js; preview per pull request; Vercel Cron for `/api/cron/*` |
| MySQL | **Managed MySQL 8**: Railway, Aiven or AWS RDS (Mumbai region `ap-south-1` where available) | Automatic daily backups, TLS, close to Indian customers |
| Images | Cloudinary | |
| Email | Resend | |
| DNS | Cloudflare or the registrar | SPF/DKIM/DMARC records for Resend |

**Database connections:** serverless functions open many connections. Use Prisma with a connection limit (`?connection_limit=5` in `DATABASE_URL`), or a pooler or Prisma Accelerate if the provider needs it.

## 3. Environment variables (`.env.example`)

```
# database
DATABASE_URL="mysql://user:pass@host:3306/cultchick?sslaccept=strict&connection_limit=5"
# auth
AUTH_SECRET= AUTH_URL= AUTH_GOOGLE_ID= AUTH_GOOGLE_SECRET=
# payments
NEXT_PUBLIC_RAZORPAY_KEY_ID= RAZORPAY_KEY_SECRET= RAZORPAY_WEBHOOK_SECRET=
# email
RESEND_API_KEY= EMAIL_FROM=
# images
CLOUDINARY_CLOUD_NAME= CLOUDINARY_API_KEY= CLOUDINARY_API_SECRET=
# shipping (Launch)
SHIPROCKET_EMAIL= SHIPROCKET_PASSWORD= SHIPROCKET_PICKUP_LOCATION= SHIPROCKET_WEBHOOK_TOKEN=
# ops
CRON_SECRET= SENTRY_DSN= TURNSTILE_SECRET= NEXT_PUBLIC_TURNSTILE_SITE_KEY=
SEED_OWNER_EMAIL= NEXT_PUBLIC_SITE_URL=
```

## 4. Release process

1. Work on a branch → open a pull request.
2. **CI (GitHub Actions)** runs on every pull request:
   - `npm ci`;
   - `npm run lint`;
   - `npm run typecheck`;
   - `npx prisma validate`;
   - `npm test`;
   - `npm run build`.
3. Vercel builds a preview, then check it with Razorpay test payments.
4. Merge to `main`, which deploys to production; the build step runs `prisma migrate deploy` before the app starts.
5. **Smoke test after each deploy:** the home and product pages load, add to bag works, a ₹1 test product in test mode works on staging, and the admin login works.
6. **Rollback:** use "Promote previous deployment" in Vercel. Migrations are written to be backward compatible, so a rollback never needs a database change.

## 5. Monitoring

| What | Tool | Alert when |
|---|---|---|
| Errors | Sentry | Any error in checkout, webhooks or cron; more than 10 errors in 5 minutes anywhere |
| Uptime | Vercel monitoring, or a free uptime checker on `/api/health` | Down for 2 minutes |
| Payments | Daily job comparing Razorpay captured payments with PAID orders | Any mismatch |
| Jobs | `Job` rows with 5 failed attempts | Each one |
| Performance | Vercel Speed Insights | Mobile LCP over 2.5 s |
| Database | Provider dashboard | CPU over 80%, storage over 80%, backup failed |

`/api/health` returns 200 when the app can reach the database.

## 6. Backups and recovery

- **Daily automated backups**, kept for 14 days. A weekly export goes to separate storage, kept for 90 days.
- **Restore drill:** once a month, restore to a scratch database and check that the order count matches.
- **Targets:**
  - **Data loss:** at most 24 hours (RPO). Turn on point-in-time recovery if the provider offers it.
  - **Downtime:** at most 4 hours (RTO).
- **If the database is lost:** restore, then replay paid Razorpay payments from the dashboard or API against the orders to find any gap.

## 7. Routine operations

| When | Task |
|---|---|
| Daily | Check the queues on Home, check Sentry, confirm COD orders |
| Weekly | Check dependency alerts, discount usage, low stock |
| Monthly | Restore drill, review staff access, review the payment reconciliation |
| Each sale or launch | Check stock, check that coupon limits are set, check Razorpay limits, do a test order |
