# cultchick: project documents

The full plan for turning the static cultchick site into a real store with an admin panel, written before any backend code. Read them in order the first time.

| # | Document | What it answers |
|---|---|---|
| 01 | [Product requirements](01-product-requirements.md) | Why we're building it, who it's for, goals, business rules, user stories, open questions |
| 02 | [User flows](02-user-flows.md) | Step by step: bag, Razorpay checkout, COD, fulfilment, login, subscriptions, refunds |
| – | [Architecture](architecture.md) | How the system is built, the safety rules, and the full feature map modelled on the Shopify admin |
| 03 | [Database](03-database.md) + [schema draft](schema.draft.prisma) | Every table, the money formula, settings, seed data |
| 04 | [API](04-api.md) | Every endpoint, request and response, errors, webhooks, cron jobs |
| 05 | [Admin panel](05-admin-panel.md) | Every admin screen, roles and permissions |
| 06 | [Integrations](06-integrations.md) | Razorpay, Auth.js, Resend, Cloudinary, Shiprocket, Sentry: setup and keys |
| 07 | [Emails and notifications](07-emails-and-notifications.md) | Every email and team alert, and when it's sent |
| 08 | [Security and compliance](08-security-and-compliance.md) | Security checklist, privacy law (DPDP), e-commerce rules, GST, product claims |
| 09 | [Deployment and operations](09-deployment-and-operations.md) | Environments, hosting, env variables, releases, monitoring, backups |
| 10 | [Testing](10-testing.md) | Test strategy and the must-pass test cases |
| 12 | [Coding conventions](12-coding-conventions.md) | Code rules, and the `CLAUDE.md` text for AI tools |
| 13 | [Roadmap](13-detailed-roadmap.md) | Phase by phase: what to build, every third-party integration and its setup, paperwork, risks, done checks |
| 14 | [Development plan](14-development-plan.md) | Every feature per phase, broken into developer tasks (DB, service, API, UI, admin, tests), sizes, dependencies and done checks |
| 15 | [Business rules](15-business-rules.md) | Every business rule with an ID, its value, who can change it and where the code enforces it |

**Stack:** Next.js (App Router, TypeScript) · MySQL · Prisma · Razorpay · Auth.js · Resend · Cloudinary · Shiprocket · Vercel

**Status:** draft for review. The open questions are in [01 §9](01-product-requirements.md#9-open-questions-for-the-owner).
