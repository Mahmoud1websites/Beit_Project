# Beit

Beit is a web app for renting and managing property. Landlords list their buildings, tenants request a unit and sign a lease, and technicians handle the repairs. The whole site works in English and Arabic, including right-to-left layout.

## Contents

- [What each role can do](#what-each-role-can-do)
- [How renting works](#how-renting-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Running the tests](#running-the-tests)
- [API overview](#api-overview)
- [Scheduled work and emails](#scheduled-work-and-emails)
- [Before you deploy](#before-you-deploy)

## What each role can do

| Role | What they can do |
| --- | --- |
| **Visitor** | Browse buildings and units on the Discover page, and sign up as a landlord or tenant. |
| **Tenant** | Request a unit, accept or deny a lease, see bills and payment history, and report repairs with photos. |
| **Landlord** | Manage buildings, units, rental requests, leases and technicians. Record rent and repair payments, assign repair jobs, view the financial report and export figures as CSV. |
| **Technician** | See assigned jobs, start them, and mark them resolved with the repair cost. |
| **Admin** | Approve, activate and deactivate landlords, manage repair categories, and view site statistics. |

Tenants can use their account right away. Landlords must be approved by an admin before they can sign in. Technician accounts are created by a landlord.

Beit records payments but does not process them. Tenants pay their landlord directly, and the landlord enters the payment.

## How renting works

1. The tenant requests a unit and chooses a move-in date.
2. The landlord accepts the request, sets the lease terms and sends the lease.
3. The unit is held for that tenant until they answer.
4. If the tenant accepts, the lease starts being billed and other requests for the unit are declined. If they deny it, the unit is free again.

Unpaid bills get a late fee of 5% by default. It is added once per bill, after 5 days, and the landlord can remove it from a bill.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios |
| Backend | Node.js, Express 5, TypeScript, Zod, Multer, node-cron, Nodemailer |
| Database | PostgreSQL, hosted on Supabase |
| Sign-in | JWT access tokens, refresh tokens in an httpOnly cookie, optional Google sign-in |
| Tests | Jest and Supertest (backend) |

## Project structure

```text
Beit_Project/
├── Beit/                   Frontend
│   └── src/
│       ├── components/     Shared interface parts
│       ├── features/       Auth, language, jobs, tickets and pop-ups
│       ├── pages/          Pages, grouped by role
│       ├── routes/         Page addresses and role protection
│       ├── services/       Calls to the API
│       └── styles/         CSS
└── backend/                API
    ├── db/migrations/      SQL migrations
    ├── src/
    │   ├── routes/         API addresses
    │   ├── controllers/    Request handling
    │   ├── services/       Business rules
    │   ├── repositories/   SQL queries
    │   ├── validators/     Input checks
    │   ├── middlewares/    Auth, uploads, rate limits and errors
    │   └── jobs.ts         Scheduled work
    ├── tests/              Backend tests
    └── uploads/            Uploaded files (not committed)
```

## Getting started

### You need

- Node.js 22.22.2 or a later 22.x release, or Node.js 24.15 or later
- npm
- A PostgreSQL database with SSL turned on, such as a Supabase project

### 1. Get the code

```bash
git clone https://github.com/Mahmoud1websites/Beit_Project.git
cd Beit_Project
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and fill in your own values. At a minimum, set:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`, which must be at least 32 characters. The example value is too short, and the server will not start with it. You can generate one with:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

### 3. Prepare the database

**If you are joining the team and using the existing database**, the tables are already there. Ask before running migrations, because they change the shared database.

**If you are starting with an empty database**, the migrations alone are not enough. The first tables, such as `users` and `leases`, were created directly in Supabase and have no migration. `backend/tests/baseSchema.sql` recreates them for the tests. It was written from how the code uses the tables, so it may differ in small ways from the live database, but it works for local development.

1. Run the contents of `backend/tests/baseSchema.sql` once, in the Supabase SQL editor or with `psql`. Do this only on an empty database.
2. Apply the migrations from the `backend` folder:

   ```bash
   npm run db:migrate
   ```

The migration command runs every file each time, so new migrations must be safe to run more than once.

### 4. Create an admin

Add these to `backend/.env`:

```env
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose-a-strong-password
ADMIN_NAME=Beit Admin
```

The password needs 8 to 72 characters, with an uppercase letter, a lowercase letter and a number. Then run:

```bash
npm run seed:admin
```

### 5. Start the backend

```bash
npm run dev
```

The API runs at `http://localhost:5000`. Open `http://localhost:5000/api/health` to check it.

### 6. Start the frontend

In a second terminal, from the project root:

```bash
cd Beit
npm install
```

Copy `Beit/.env.example` to `Beit/.env`, then run:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Environment variables

Never commit a `.env` file. Both are already ignored by Git.

### Backend (`backend/.env`)

| Variable | Required | What it is for |
| --- | --- | --- |
| `DATABASE_URL` | Yes* | PostgreSQL connection string |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | No* | Use these instead of `DATABASE_URL`, or to override parts of it |
| `JWT_ACCESS_SECRET` | Yes | Signs access tokens. At least 32 characters. |
| `JWT_ACCESS_EXPIRES` | No | Access token lifetime. Default: `15m` |
| `JWT_REFRESH_EXPIRES` | No | Refresh token lifetime, in whole days. Default: `7d` |
| `PORT` | No | API port. Default: `5000` |
| `NODE_ENV` | No | Set to `production` when deployed. Default: `development` |
| `CLIENT_URL` | No | Frontend address, used for CORS and email links. Default: `http://localhost:5173` |
| `GOOGLE_CLIENT_ID` | No | Turns on Google sign-in |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Mail server for sending emails. For Gmail, use an app password. |
| `EMAIL_NOTIFICATIONS` | No | Set to `false` to stop notification emails. Password reset emails are still sent. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | No | Used only by `npm run seed:admin` |

\* Set either `DATABASE_URL` or the separate `DB_` values.

### Frontend (`Beit/.env`)

| Variable | Required | What it is for |
| --- | --- | --- |
| `VITE_API_URL` | No | API address. Default: `http://localhost:5000/api` |
| `VITE_GOOGLE_CLIENT_ID` | No | Google sign-in. Use the same client ID as the backend. |

For Google sign-in, also add the frontend address to **Authorized JavaScript origins** in your Google OAuth client.

## Scripts

Run these from the folder shown.

| Folder | Command | What it does |
| --- | --- | --- |
| `backend` | `npm run dev` | Starts the API and restarts it when files change |
| `backend` | `npm run build` | Compiles to `dist/` |
| `backend` | `npm start` | Runs the compiled API |
| `backend` | `npm run db:migrate` | Applies the SQL migrations |
| `backend` | `npm run seed:admin` | Creates the first admin |
| `backend` | `npm test` | Runs the backend tests |
| `Beit` | `npm run dev` | Starts the frontend |
| `Beit` | `npm run build` | Checks types and builds to `dist/` |
| `Beit` | `npm run preview` | Serves the built frontend locally |
| `Beit` | `npm run lint` | Checks the code with ESLint |

## Running the tests

**The tests erase the database they use.** They only accept a database on `localhost`, given through `TEST_DATABASE_URL`, and never use the one in `.env`. The local PostgreSQL server must have SSL turned on.

From the `backend` folder, on macOS, Linux or Git Bash:

```bash
TEST_DATABASE_URL=postgresql://postgres:password@localhost:5432/beit_test npm test
```

In Windows PowerShell:

```powershell
$env:TEST_DATABASE_URL="postgresql://postgres:password@localhost:5432/beit_test"
npm test
```

There are no frontend tests yet.

## API overview

All addresses start with `/api`. Protected routes need an `Authorization: Bearer <access token>` header.

| Address | Who can use it | What it covers |
| --- | --- | --- |
| `/health` | Everyone | Server check |
| `/public/buildings` | Everyone | Listings for the Discover page |
| `/auth` | Everyone | Sign-up, sign-in, Google sign-in, token refresh, sign-out, password reset |
| `/users` | Signed-in users | Own profile. Landlords also manage technicians here. |
| `/admin` | Admin | Statistics, landlords, repair categories |
| `/buildings`, `/units` | Landlord | Properties |
| `/leases`, `/lease-terms` | Landlord | Leases and the terms offered to tenants |
| `/rental-requests` | Tenant, landlord | Rental requests, and the tenant's answer to a lease |
| `/rent-ledger`, `/maintenance-pay` | Landlord | Rent and repair payments |
| `/financial-report` | Landlord | Income and cost figures |
| `/landlord/tickets` | Landlord | Repair requests and technician assignment |
| `/landlord/late-fee-policy` | Landlord | Late fee rule (API only, there is no page for it) |
| `/tenant/tickets`, `/tenant/payments` | Tenant | The tenant's repairs, bills and payments |
| `/tickets/assigned` | Technician | Assigned jobs |

## Scheduled work and emails

While the API is running, it updates leases, bills and late fees every hour. From 8 AM server time, it also prepares reminders for bills and for leases that are ending.

Emails are sent for events such as rental requests, leases and repairs. **Once the SMTP values are filled in, emails go to the real addresses in the database**, so use `EMAIL_NOTIFICATIONS=false` when you develop with real data.

Without SMTP values, notification emails are skipped. In development, password reset links are printed in the backend terminal instead. A reset link works for 10 minutes.

## Before you deploy

- Set `NODE_ENV=production`, and serve both parts over HTTPS. The sign-in cookie requires it.
- Set `CLIENT_URL` to the exact address of the deployed frontend.
- Set `VITE_API_URL` before building the frontend, because it is fixed at build time.
- Send all frontend addresses to `index.html`, so that refreshing a page such as `/landlord/units` works.
- Keep `backend/uploads/` on permanent storage. Building photos, repair photos and lease PDFs are saved there, and a host with a temporary disk would lose them.
- Keep the API running all the time if you can. Bills and reminders are only processed while it is on.
