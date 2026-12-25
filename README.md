# Consignly: last-mile delivery tracker

[![CI](https://github.com/Shivam0832/consignly/actions/workflows/ci.yml/badge.svg)](https://github.com/Shivam0832/consignly/actions/workflows/ci.yml)

A full-stack delivery platform with separate customer, agent and admin consoles. Customers get a price and book, admins set zones and pricing and assign agents by hand or automatically, and agents move each parcel through a fixed set of stages. Every status change is kept in an append-only history.

**Stack:** React, Vite, Node.js, Express, Sequelize, PostgreSQL (SQLite for local use), JWT

**Highlights**

- 25 REST endpoints with role-based access checked on the server
- One rate engine for both the quote and the final charge, so the two can't differ
- Automatic assignment to the nearest available agent by GPS, falling back to the least busy
- Order changes and their history entry saved in one database transaction
- API tests run on every push

> **Live demo:** [consignly.vercel.app](https://consignly.vercel.app). If it says the demo is paused, the full app still runs locally with the steps below.

## Screenshots

| Admin overview | Order tracking |
|---|---|
| ![Admin overview with order counts and a daily chart](docs/screenshots/admin-overview.png) | ![Order page showing the parcel route and status history](docs/screenshots/order-tracking.png) |
| **Order management** | **Agent view on a phone** |
| ![Order list with filters](docs/screenshots/admin-orders.png) | <img src="docs/screenshots/agent-phone.png" alt="Agent job list on a phone" width="260"> |

## Project layout

```
lastmile/
├── backend/     Node.js + Express + Sequelize API
├── frontend/    React (Vite) client — customer / agent / admin consoles
└── README.md    (this file)
```

A separate **[SYSTEM_DESIGN.md](./SYSTEM_DESIGN.md)** covers the rate
engine, zone detection, auto-assignment, and failed-delivery handling in
more depth.

---

## Quick start (local)

Requirements: Node.js 22.12+, npm. No external services required — SQLite and
console-logged notifications work out of the box.

### Backend

```bash
cd backend
cp .env.example .env          # then set SEED_PASSWORD, the password for the demo logins
npm install
npm run db:sync               # creates all tables
npm run seed                  # seeds zones, rate cards, and demo logins
npm run dev                   # http://localhost:4000
```

Run the API test suite (uses a throwaway SQLite file):

```bash
npm test
```

### Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api to :4000)
```

Open `http://localhost:5173` and log in with any of the seeded accounts
(they all use the `SEED_PASSWORD` you set in `backend/.env`):

| Role     | Email                  | Notes                        |
|----------|-------------------------|-------------------------------|
| Admin    | admin@lastmile.com      | Full platform control         |
| Agent    | agent1@lastmile.com     | Based in North Zone           |
| Agent    | agent2@lastmile.com     | Based in South Zone           |
| Customer | customer@lastmile.com   | Can place & track orders      |

Seeded pincodes: North Zone `110001–110003`, South Zone `560001–560003`,
East Zone `700001–700003` (no agent seeded in East — useful for testing the
auto-assignment "widen search" fallback described in SYSTEM_DESIGN.md).

---

## Deploying on Vercel

The site and the API run in one Vercel project, on one address. The API is a single Vercel
Function (`frontend/api/index.js`) that loads the Express app from `backend/`.

1. Import this repo in Vercel and set **Root Directory** to `frontend`.
2. Under **Storage**, create a Neon Postgres database and connect it to the project. This adds
   `DATABASE_URL`. Pick the region closest to the one your functions run in.
3. Under **Settings > Environment Variables**, add these for Production:
   - `JWT_SECRET`: a long random string, 32 characters or more (`openssl rand -hex 32`)
   - `SEED_PASSWORD`: a private password for the demo logins, 8 characters or more
4. Redeploy.

Each production build creates any missing tables and refreshes the demo data; orders are kept.
Until all three settings exist, and on preview deployments, the site shows its home page and a
"demo is paused" screen. The build log lists what is missing. To pause the demo again, remove one
of the settings and redeploy.

Good to know:

- Login and tracking limits are counted in memory, so they apply per running copy of the function.
- Changing a table's columns needs a migration; the build only creates tables that don't exist.

Suggested demo flow: log in as the customer and place an order (pickup `110001`, drop `560001`),
log in as the admin and auto-assign it, log in as the assigned agent and move it through to
Delivered, then open it again as the customer to see the full timeline.

## Deploying the API separately (optional)

The API is also a normal Node.js server, so it can run on Render, Railway or similar.

### Backend (Render / Railway)

1. Push this repo to GitHub.
2. Create a new **Web Service** pointing at `backend/`.
   - Build command: `npm install`
   - Start command: `npm run db:sync && npm run seed && npm start`
     (safe to keep: the seed only fills in missing demo data. The demo accounts
     always use `SEED_PASSWORD` when it is set).
   - Add environment variables from `.env.example`. For a real deployment,
     set:
     ```
     DB_DIALECT=postgres
     DATABASE_URL=<your managed Postgres URL>
     PG_SSL=true
     JWT_SECRET=<a long random string>   # openssl rand -hex 32
     SEED_PASSWORD=<a private password>  # for the demo accounts, admin included
     NODE_ENV=production                  # refuses to boot with a weak secret
     CORS_ORIGIN=https://your-frontend.vercel.app
     ```
     Render/Railway both offer a free/low-cost managed Postgres add-on —
     attach one and copy its connection string into `DATABASE_URL`.
   - (Optional) Add `SMTP_*` variables to send real emails — see the SMTP
     section in `.env.example` for free-tier options (Gmail app password,
     Brevo, Ethereal for testing).
3. Note the deployed URL, e.g. `https://lastmile-api.onrender.com`.

### Frontend (Vercel / Render Static Site / Railway)

1. Create a new **Static Site** / **Vite** project pointing at `frontend/`.
   - Build command: `npm install && npm run build`
   - Output directory: `dist`
   - Environment variables: `VITE_API_URL=https://lastmile-api.onrender.com`
     (the deployed backend URL from above, no trailing slash) and `VITE_BACKEND_ONLINE=true`.
2. Deploy. The frontend calls `${VITE_API_URL}/api/...` directly in
   production (see `frontend/src/api/client.js`), so no proxy config is
   needed once these are set.

---

## Database schema

Modeled with Sequelize (`backend/src/models/`), portable between SQLite
(dev) and Postgres (prod) via a single `DB_DIALECT` env var — no code
changes required either way.

```
User (id, name, email, password, role, phone,
      isAvailable, currentLat, currentLng, homeZoneId)
  role: CUSTOMER | AGENT | ADMIN
  isAvailable/currentLat/currentLng/homeZoneId are agent-only fields

Zone (id, name)
Area (id, pincode [unique], zoneId)         -- pincode -> zone lookup

RateCard (id, orderType, zoneType, baseCharge, ratePerKg)
  unique (orderType, zoneType)               -- 4 rows: {B2B,B2C} x {INTRA,INTER}

CodSurcharge (id, orderType [unique], type, value)
  type: FLAT | PERCENT

Order (id, orderNumber [unique],
       customerId -> User, createdByAdminId -> User (nullable),
       pickupAddress, pickupPincode, pickupZoneId -> Zone,
       dropAddress,   dropPincode,   dropZoneId   -> Zone,
       lengthCm, breadthCm, heightCm, actualWeightKg,
       volumetricWeightKg, billableWeightKg,
       orderType, paymentType, zoneType,
       baseCharge, weightCharge, codSurcharge, totalCharge,
       status, assignedAgentId -> User (nullable),
       scheduledDate, failureReason)

TrackingHistory (id, orderId -> Order, status, note,
                  actorId -> User (nullable), actorRole, createdAt)
  -- append-only; application code never UPDATEs or DELETEs a row here

Notification (id, orderId -> Order, userId -> User,
               channel, subject, message, status, createdAt)
  channel: EMAIL | SMS
```

**Relationships:** `Order` belongs to a customer, optionally an
admin-creator, an assigned agent, and a pickup/drop `Zone` each. `Zone` has
many `Area`s (pincodes) and many agent `User`s (their home zone). `Order`
has many `TrackingHistory` rows (the immutable audit trail) and many
`Notification` rows (the delivery log for every email/SMS sent).

---

## Rate calculation logic

Implemented once, in `backend/src/utils/rateEngine.js`, and used by *both*
the price-preview endpoint and order creation — so the quoted price and the
charged price can never drift apart.

1. **Zone detection** — `pickupPincode` and `dropPincode` are each looked
   up in the `Area` table to find their `Zone`. An unmapped pincode returns
   a clear `422 ZONE_NOT_FOUND` error rather than silently guessing.
2. **Volumetric weight** — `(L × B × H) ÷ 5000` (the divisor is
   `VOLUMETRIC_DIVISOR` in `.env`, so it's adjustable without a code
   change).
3. **Billable weight** — `max(actualWeightKg, volumetricWeightKg)`.
4. **Zone type** — `INTRA` if pickup zone == drop zone, else `INTER`.
5. **Rate card lookup** — the `RateCard` row for
   `(orderType, zoneType)` supplies `baseCharge` and `ratePerKg`.
   `weightCharge = billableWeight × ratePerKg`;
   `goodsCharge = baseCharge + weightCharge`.
6. **COD surcharge** — only if `paymentType === "COD"`, using the
   `CodSurcharge` row for that `orderType`: either a flat ₹ amount or a
   percentage of `goodsCharge`.
7. **Total** — `goodsCharge + codSurcharge`.

Every number above comes from the database (`RateCard`, `CodSurcharge`,
`Area`/`Zone`) — an admin can change every price on the platform from the
**Rate Cards** and **Zones** screens with zero deploys.

---

## API reference

Base URL: `/api`. All endpoints except `/auth/register` and `/auth/login`
require `Authorization: Bearer <token>`.

### Auth
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | Customer self-registration only |
| POST | `/auth/login` | public | Returns `{ token, user }` |
| GET | `/auth/me` | any | Current user |

### Zones & Areas
| Method | Path | Access |
|---|---|---|
| GET | `/zones` | any authenticated |
| POST | `/zones` `{name}` | ADMIN |
| DELETE | `/zones/:id` | ADMIN |
| POST | `/zones/areas` `{pincode, zoneId}` | ADMIN |
| DELETE | `/zones/areas/:id` | ADMIN |

### Rate cards
| Method | Path | Access |
|---|---|---|
| GET | `/rate-cards` | any authenticated |
| POST | `/rate-cards` `{orderType, zoneType, baseCharge, ratePerKg}` | ADMIN |
| POST | `/rate-cards/cod-surcharge` `{orderType, type, value}` | ADMIN |

### Orders
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/orders/calculate` | any authenticated | Price preview, no order created |
| POST | `/orders` | CUSTOMER, ADMIN | Admin may pass `customerId` or `customerEmail` |
| GET | `/orders?status=&zoneId=&agentId=&orderType=&paymentType=&q=&limit=&offset=` | any | Role-scoped: customers see their own, agents see assigned, admin sees all + filters. `q` searches order numbers; returns `{orders, total}` (default page 100, max 500) |
| GET | `/orders/:id` | any (owner/assignee/admin) | Full detail incl. tracking history |
| POST | `/orders/:id/assign` `{agentId}` | ADMIN | Manual assignment |
| POST | `/orders/:id/auto-assign` | ADMIN | Best available agent; only for `PLACED`/`RESCHEDULED` orders. Response includes `assignment` |
| PATCH | `/orders/:id/status` `{status, note?, failureReason?}` | ADMIN, AGENT | Agent limited to legal transitions; admin can override to any status |
| POST | `/orders/:id/reschedule` `{newDate, autoAssign?}` | CUSTOMER, ADMIN | Only valid on a `FAILED` order; `newDate` must be today or later. `assignment.assigned` says whether an agent was found |
| POST | `/orders/:id/cancel` `{reason?}` | CUSTOMER, ADMIN | Customers: own order, before pickup. Admin: any open order |

### Admin
| Method | Path | Access |
|---|---|---|
| POST | `/admin/users` `{name,email,password,role,homeZoneId?}` | ADMIN — creates AGENT/ADMIN accounts |
| GET | `/admin/users?role=` | ADMIN |
| GET | `/admin/stats` | ADMIN — dashboard counts |
| PATCH | `/admin/agents/:id/status` `{isAvailable?, currentLat?, currentLng?, homeZoneId?}` | ADMIN, AGENT (self) |

---

## Order status lifecycle

```
PLACED → ASSIGNED → PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED
                                     ↓               ↓
                                  FAILED ─────────→ FAILED
                                     ↓
                               RESCHEDULED → ASSIGNED → … (loop until delivered)

PLACED / ASSIGNED → CANCELLED (also reachable)
```

Enforced in `backend/src/utils/constants.js` (`AGENT_TRANSITIONS`) and
checked in `orderController.updateStatus` — an agent's `PATCH .../status`
call is rejected with `409` if it isn't a legal next step from the order's
current status. Agents only move parcels forward or mark an attempt failed;
cancelling (`POST .../cancel`) and rescheduling (`POST .../reschedule`)
have their own endpoints. **Admins bypass this map entirely** (the explicit "override
any order status" requirement) — every transition, legal or overridden,
still writes one row to `TrackingHistory` with a timestamp and the acting
user, so the audit trail is complete either way. `TrackingHistory` rows are
only ever inserted, never updated or deleted, by any code path in the app.

---

## Notifications

`backend/src/utils/notify.js` sends an email (via `nodemailer`/SMTP, any
free-tier provider — see `.env.example`) and logs an SMS line to the
console (swap `sendSms()` for a real Twilio/Fast2SMS call when ready) on
**every** status change, failed-delivery notice, and reschedule
confirmation. Both channels are logged to the `Notification` table
regardless of whether SMTP is configured, so delivery of every message —
sent, skipped, or failed — is auditable from the database even without
external services set up.

---

## Design notes / trade-offs

- **Sequelize:** one model layer that runs on SQLite for local work and
  Postgres in production, switched by a single environment variable.
- **`sync()` instead of formal migrations:** appropriate for this project's
  scope; a growing production schema would move to `sequelize-cli`
  migrations without touching model code.
- **SMS as a logging stub:** keeps the whole flow runnable with zero paid
  services while leaving a single, obvious function (`sendSms`) to wire up
  a real provider.

## License

[MIT](LICENSE)
