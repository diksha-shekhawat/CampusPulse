# 🎓 Campus Pulse

A role-based campus social platform for JKLU university students — built as a V1 academic project.

Students follow clubs, vote on polls, RSVP to events, like and bookmark posts, and browse a live feed. Organisations publish announcements, polls, and events. Admins manage the platform.

---

## 🧱 Tech Stack

| Layer      | Technology                                                          |
|------------|---------------------------------------------------------------------|
| Frontend   | React 19, Vite 8, React Router 7                                    |
| Backend    | Node.js, Express 5                                                  |
| Database   | MongoDB Atlas, Mongoose 9                                           |
| Storage    | Cloudinary + Multer (in-memory streaming, no disk writes)           |
| Auth       | JWT httpOnly cookies, bcryptjs                                      |
| Security   | Helmet, CORS (allowlist), Rate Limiting (`express-rate-limit` + `rate-limit-redis`), env-based secrets |
| Deployment | Vercel (frontend) + Render (backend)                                |

---

## 🗂️ Project Structure

```
CampusPulse/
├── client/               # React frontend (Vite)
│   ├── src/
│   │   ├── App.jsx           # Routing & Organisation Publishing Studio
│   │   ├── components/       # AuthPages, Dashboard, PostCard
│   │   ├── config/api.js     # Centralised API base URL
│   │   └── context/AuthContext.jsx  # Global auth state
│   ├── .env.example
│   └── vercel.json           # SPA rewrite rule for Vercel
│
└── server/               # Express backend
    ├── src/
    │   ├── config/
    │   │   ├── db.js         # MongoDB Atlas connection
    │   │   ├── cloudinary.js # Cloudinary stream upload & delete helpers
    │   │   ├── redis.js      # Optional Redis client & rate-limit-redis store
    │   │   └── seed.js       # Admin, student & org seeder
    │   ├── controllers/      # Route logic
    │   ├── middleware/        # protect, authorize, uploadPostImage, rateLimiter
    │   ├── models/           # Mongoose schemas
    │   ├── routes/           # Express routers
    │   └── app.js            # Express app setup (Helmet, CORS, trust proxy)
    └── .env.example
```

---

## ⚙️ Local Setup

### Prerequisites
- Node.js ≥ 18
- MongoDB Atlas account (free tier works)

### 1. Clone & install

```bash
git clone https://github.com/diksha-shekhawat/CampusPulse.git
cd CampusPulse

npm install --prefix server
npm install --prefix client
```

### 2. Configure environment variables

**Backend** — copy and fill in `server/.env`:

```bash
cp server/.env.example server/.env
```

```env
PORT=5050
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/campuspulse?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_key
CLIENT_URL=http://localhost:5173

# Cloudinary (required for post image/poster uploads)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Optional Redis URL for distributed rate limiting (falls back to in-memory store if omitted)
REDIS_URL=
```

**Frontend** — copy `client/.env.example` (optional for local dev, defaults to `http://localhost:5050`):

```bash
cp client/.env.example client/.env
```

### 3. Seed the database

Run once to create the Admin account and a sample Organisation:

```bash
node server/src/config/seed.js
```

This prints the generated credentials to the console — save them.

### 4. Start development servers

```bash
# Terminal 1 — backend (nodemon, port 5050)
npm run dev --prefix server

# Terminal 2 — frontend (Vite, port 5173)
npm run dev --prefix client
```

Open **http://localhost:5173**

---

## 👤 Roles & Demo Credentials

| Role         | How to get credentials                        |
|--------------|-----------------------------------------------|
| **Admin**    | Printed by `seed.js` on first run             |
| **Organisation** | Admin creates org accounts from the Admin dashboard; temp password is printed |
| **Student**  | Self-register at `/register` with a `@jklu.edu.in` email |

---

## 🗺️ API Routes Summary

### Auth
| Method | Endpoint                        | Access    |
|--------|---------------------------------|-----------|
| POST   | `/api/auth/student/register`    | Public    |
| POST   | `/api/auth/student/login`       | Public    |
| POST   | `/api/auth/organisation/login`  | Public    |
| POST   | `/api/auth/admin/login`         | Public    |
| GET    | `/api/auth/me`                  | Protected |
| POST   | `/api/auth/logout`              | Protected |

### Posts
| Method | Endpoint                       | Access        |
|--------|--------------------------------|---------------|
| POST   | `/api/posts`                   | Organisation  |
| GET    | `/api/posts/feed`              | Public/Auth   |
| GET    | `/api/posts/my-posts`          | Organisation  |
| GET    | `/api/posts/saved`             | Student       |
| GET    | `/api/posts/upcoming-events`   | Public        |
| DELETE | `/api/posts/:id`               | Organisation  |
| POST   | `/api/posts/:id/vote`          | Student       |
| POST   | `/api/posts/:id/register`      | Student       |
| POST   | `/api/posts/:id/like`          | Student       |
| DELETE | `/api/posts/:id/like`          | Student       |
| POST   | `/api/posts/:id/save`          | Student       |
| DELETE | `/api/posts/:id/save`          | Student       |

### Organisations
| Method | Endpoint                          | Access    |
|--------|-----------------------------------|-----------|
| GET    | `/api/organisations`              | Public    |
| POST   | `/api/organisations/:id/follow`   | Student   |
| DELETE | `/api/organisations/:id/follow`   | Student   |

### Admin
| Method | Endpoint                         | Access |
|--------|----------------------------------|--------|
| POST   | `/api/admin/organisations`       | Admin  |

---

## 🛡️ Security & Cloud Capabilities

### Rate Limiting (`express-rate-limit` + `rate-limit-redis`)
Sensitive endpoints are protected against brute-force attacks and API flooding. When a limit is exceeded, the server responds with **HTTP `429 Too Many Requests`** and a JSON payload:
```json
{
  "success": false,
  "message": "Too many authentication attempts from this IP. Please try again after 15 minutes.",
  "retryAfterSeconds": 900
}
```

| Limiter | Applied Routes | Key | Default Limit |
|---------|----------------|-----|---------------|
| `authRateLimiter` | `/api/auth/student/register`, `/api/auth/*/login` | Client IP | 10 req / 15 min |
| `otpRateLimiter` | `/api/auth/organisation/change-password` (and OTP/recovery routes) | User ID or IP | 5 req / 15 min |
| `sensitiveActionRateLimiter` | Post create/delete, vote, RSVP, like, save, follow/unfollow | User ID or IP | 30 req / 1 min |
| `publicApiRateLimiter` | `/api/posts/feed`, `/api/posts/upcoming-events`, `/api/posts/saved`, `/api/posts/my-posts`, `/api/organisations`, `/api/health` | User ID or IP | 100 req / 15 min |

- Set `REDIS_URL` in `server/.env` to store counters in Redis via `rate-limit-redis` across multiple backend instances. When `REDIS_URL` is omitted, `express-rate-limit` falls back automatically to its in-memory store.
- Limits can be overridden via `RATE_LIMIT_AUTH_MAX`, `RATE_LIMIT_OTP_MAX`, `RATE_LIMIT_ACTION_MAX`, and `RATE_LIMIT_PUBLIC_MAX`.

### Cloud Image Uploads (`Multer` + `Cloudinary`)
- Organisations can attach images/posters to **Announcement**, **Poll**, and **Event** posts.
- Uploaded files are kept in memory (`multer.memoryStorage()`), validated for type (`JPEG`, `PNG`, `WEBP`, `GIF`) and size (`max 5 MB`), and streamed directly to Cloudinary (`campuspulse/posts`) without touching server disk.
- Deleting a post also removes its associated asset from Cloudinary via `imagePublicId`.

---

## 🚀 Deployment

### Backend → Render
1. Create a new **Web Service** pointing to the repo root, build command `npm install --prefix server`, start command `node server/src/server.js`
2. Add environment variables: `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL=<your-vercel-url>`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and optionally `REDIS_URL`

### Frontend → Vercel
1. Set **Root Directory** to `client`
2. Add environment variable: `VITE_API_URL=<your-render-url>`
3. `vercel.json` SPA rewrite is already included

---

## 📋 V1 Feature Checklist

- [x] Student registration (JKLU email domain check)
- [x] JWT httpOnly cookie auth (student, org, admin)
- [x] Session restore on page reload
- [x] Organisation account creation by Admin
- [x] Org mandatory first-login password change
- [x] Post types: Normal (photo+caption), Poll, Event
- [x] Student dual feed — Discover & Following tabs
- [x] Club directory with follow/unfollow
- [x] Poll voting (1 vote per student, enforced server-side)
- [x] Event RSVP with toggle cancel + past-event guard
- [x] Like & Save (bookmark) with idempotent toggle
- [x] Saved bookmarks tab
- [x] Upcoming events spotlight (Today / Tomorrow / Upcoming)
- [x] Card-level inline alerts (no global banners)
- [x] Helmet security headers
- [x] Rate limiting (`express-rate-limit` + `rate-limit-redis` with HTTP 429 responses)
- [x] Cloud image/poster uploads for all post types (`Multer` memory storage + `Cloudinary`)
- [x] Centralised API config (env-driven base URL)
- [x] Vercel SPA rewrite + `.env.example` files
