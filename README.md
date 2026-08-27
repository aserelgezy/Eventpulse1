Live demo: (Vercel link coming soon)

# EventPulse — Event Management Platform API
A Node.js / Express / MongoDB backend for managing events, categories, registrations, and real-time announcements.

## Tech Stack
- Node.js, Express 5
- MongoDB with Mongoose
- JWT authentication, bcrypt password hashing
- Socket.io for real-time announcements
- express-validator for input validation
- Jest + Supertest for testing

## Project Structure
```
EventPulse/
├── api/              # Vercel serverless entry point
├── config/           # DB connection, Socket.io setup
├── controllers/      # Business logic
├── middleware/       # Auth, RBAC, validation, error handling
├── models/           # Mongoose schemas (User, Event, Category, Registration, Message)
├── routes/           # Express routers
├── seed/             # Database seed script
├── tests/            # Jest unit + integration tests
├── utils/            # AppError, asyncHandler, signToken
├── app.js            # Express app (routes + middleware)
├── server.js         # Traditional server entry point (local/VM/Render/Railway)
└── vercel.json        # Vercel deployment config
```

## Setup
```bash
npm install
cp .env.example .env   # then fill in your real MONGO_URI and JWT_SECRET
npm run seed            # populates categories, an admin user, and sample events
npm run dev              # starts the server with nodemon
```

The seed script creates an admin account using the `ADMIN_EMAIL` / `ADMIN_PASSWORD` values from your `.env`.

## Running Tests
```bash
npm test
```
Runs the full Jest suite: unit tests for `AppError` and `asyncHandler` (success + failure cases), and Supertest integration tests for the Events and Registrations APIs (CRUD, validation, RBAC, capacity limits, duplicate prevention). The Event/Registration/User models are mocked in these tests so they run without a live database connection — treat a full manual pass against your real MongoDB as the final smoke test before submitting.

## API Overview

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user (bcrypt-hashed password, duplicate email rejected) |
| POST | `/api/auth/login` | Public | Log in, returns a JWT containing `id` and `role` |

### Events
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/events` | Public | List events. Supports filtering, pagination, sorting, search (see below) |
| GET | `/api/events/:id` | Public | Get a single event (category populated) |
| POST | `/api/events` | Admin | Create an event |
| PATCH | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| GET | `/api/events/:id/announcements` | Public | Announcement history for an event |

**Query parameters for `GET /api/events`:**
- `?category=<id>` — filter by category ObjectId
- `?city=Cairo` — case-insensitive city filter
- `?startDate=2026-01-01&endDate=2026-12-31` — filter by date range
- `?search=keyword` — case-insensitive search across title + description
- `?page=1&limit=10` — pagination (response includes `total`, `page`, `limit`, `totalPages`)
- `?sortBy=date` or `?sortBy=-date` — sort by event date
- `?sortBy=registrations` — sort by number of registrations (descending)

All filters can be combined in a single request, e.g.:
`GET /api/events?city=Cairo&category=<id>&search=music&page=1&limit=5&sortBy=date`

### Categories
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/categories` | Public | List categories |
| POST | `/api/categories` | Admin | Create a category |

### Registrations
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/registrations` | Authenticated | Register for an event (rejects at full capacity or on duplicate registration) |
| GET | `/api/registrations/my` | Authenticated | List the logged-in user's registrations, with event details |
| DELETE | `/api/registrations/:id` | Authenticated (owner only) | Cancel your own registration |

### Health
| Method | Route | Description |
|---|---|---|
| GET | `/health` | Server uptime + MongoDB connection status |

## Real-Time Announcements (Socket.io)

Connect with a JWT (the same token from `/api/auth/login`):
```js
const socket = io('http://localhost:5000', { auth: { token: '<your JWT>' } });
```

Events:
- `joinEventRoom(eventId, callback)` — join the room for an event you're registered for (admins can join any room)
- `leaveEventRoom(eventId)` — leave an event's room
- `sendAnnouncement({ eventId, message }, callback)` — **admin only**. Persists the message via the `Message` model and broadcasts it to that event's room only
- Listen for `newAnnouncement` to receive broadcasts in real time

> **Deployment note:** Socket.io needs a persistent connection. Standard Vercel serverless functions do not keep connections open between requests, so real-time features will not work reliably on Vercel. Deploy the REST API to Vercel for grading, and if you need to demo the live Socket.io features, run `npm start` on a host that supports long-lived connections (Render, Railway, Fly.io, or your own machine).

## Deployment (Vercel + MongoDB Atlas)

1. Push this repository to GitHub (see Git Workflow below).
2. Go to [vercel.com](https://vercel.com), **Add New Project**, import your GitHub repo.
3. In **Project Settings → Environment Variables**, add every variable from your `.env` file (`MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
4. Deploy. Vercel will use `vercel.json` and route all requests through `api/index.js`.
5. In MongoDB Atlas, under **Network Access**, allow access from anywhere (`0.0.0.0/0`) or add Vercel's IP ranges, since serverless functions don't have a fixed IP.
6. Once deployed, confirm it works: `https://<your-project>.vercel.app/health` should return `"connected": true`.

## Git Workflow

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat: add event filtering and pagination`
- `fix: correct capacity check off-by-one`
- `docs: add API documentation to README`

To tag a release:
```bash
git tag -a v1.0.0 -m "EventPulse v1.0.0"
git push origin v1.0.0
```

To open a Pull Request, push a feature branch and open a PR against `main` describing the project (see this README for content to reuse).
