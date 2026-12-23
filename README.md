# EyeROV Equipment Tracker

A web app for tracking company equipment: what exists, its status, and who is responsible for it. Changes appear live for everyone who is signed in.

**Live app:** https://equipment-tracker-dn5j.onrender.com/login

> If the app is on Render's free plan, the first visit after a quiet period can take a little while to load.

## Features

**Equipment**
- Add, view, edit and delete equipment
- Statuses: Available, In Use, Maintenance, Retired
- Assign equipment to an employee
- Table view with search, filters, sorting and pagination
- Board view with drag-and-drop between statuses
- "All" and "My Items" views, with status counts
- Pin items for quick access (pins are private to each user)

**Categories**
- Categories with one level of subcategories
- Any signed-in user can add a category; only admins can edit or delete one

**Analytics**
- Charts of the equipment you created: by status, by category and by month

**Accounts and security**
- Registration with email verification code (OTP)
- JWT access token (15 minutes) and rotating refresh token (7 days) in HttpOnly cookies
- Passwords hashed with Argon2

**Admin**
- View users, disable or enable accounts, and delete users who have created no equipment
- Manage categories

**Real-time and performance**
- Live updates with Socket.IO
- Optional Redis caching
- Virtualised board columns

## Who can do what

| Action | User | Admin |
|---|---|---|
| View and add equipment | Yes | Yes |
| Edit or delete equipment | Only items they created | Any item |
| Add categories | Yes | Yes |
| Edit or delete categories | No | Yes |
| Manage users | No | Yes |

## How to use

1. Open the app and register with your name, email and password.
2. Enter the code sent to your email (check spam too).
3. Sign in.
4. Click **Add Equipment**, fill in the details and save.
5. Switch between table and board views. On the board, drag a card you are allowed to edit to change its status.
6. Use the menu to open Analytics and Pinned items.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16, React 19, TypeScript, custom Node server |
| API | tRPC, Zod, TanStack Query |
| Database | PostgreSQL (Neon), Prisma 7 |
| UI | Tailwind CSS 4, Radix UI, TanStack Table, dnd-kit, React Virtuoso, Recharts |
| Real-time | Socket.IO |
| Cache | Redis |
| Email | Nodemailer (SMTP) |
| Deployment | Docker, Render |

## Run it locally

You need Node.js 22, a PostgreSQL database and an SMTP account.

```bash
git clone https://github.com/Sathish372005s/equipment-tracker.git
cd equipment-tracker
npm install
```

Copy `.env.example` to `.env` and fill it in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Random string, at least 32 characters |
| `JWT_REFRESH_SECRET` | A different random string, at least 32 characters |
| `SMTP_HOST`, `SMTP_PORT` | Email server |
| `SMTP_USER`, `SMTP_PASSWORD` | Email login |
| `SMTP_FROM` | Sender address |
| `APP_URL` | `http://localhost:3000` for local use |
| `REDIS_URL` | Optional, enables caching |

Set up the database and start the app:

```bash
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open http://localhost:3000.

The first seed adds categories. After registering your first user, run `npm run db:seed` again to add sample equipment.

### Make a user an admin

Run `npx prisma studio`, open the `User` table, set `isAdmin` to `true` for your account, then sign out and in again.

## Run with Docker

Create `.env` as above (without `REDIS_URL` unless you have a Redis server), make sure the database is set up, then:

```bash
docker compose up --build -d
docker compose logs -f app
docker compose down
```

## Deploy on Render

1. Create a **Web Service** from this repository with **Docker** as the language.
2. Choose a region near your database.
3. Add the environment variables, without quotes. Set `APP_URL` to your Render URL and `HOSTNAME` to `0.0.0.0`.
4. Deploy.

Render's free web services block SMTP ports 25, 465 and 587. Use a provider that supports port 2525 (for example Brevo), or a paid instance.

Run a single instance: live updates are not shared between multiple servers.

## Project structure

```
prisma/            Database schema and seed data
server.ts          Custom server with Next.js and Socket.IO
src/app/           Pages and API route
src/components/    UI components
src/hooks/         Client hooks, including live updates
src/lib/           Auth, cache, email, database and socket helpers
src/server/api/    tRPC routers
```