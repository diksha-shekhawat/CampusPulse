# 🎓 Campus Pulse — Complete Technical Deep Dive

> *Explained as if you're learning full-stack development for the first time.*

---

## 🗺️ The Big Picture — What Even Is This App?

Campus Pulse is a **social platform for a college (JKLU)**. Think of it like a mini Instagram, but only for campus clubs and students.

Three types of users exist:
| Role | Who | What they can do |
|------|-----|-----------------|
| **Student** | Any JKLU student | Browse feed, follow clubs, vote on polls, RSVP to events, like & save posts |
| **Organisation** | A campus club (ACM, Coding Club, etc.) | Publish posts, polls, events |
| **Admin** | Platform administrator | Create organisation accounts |

---

## 🏗️ The Architecture — 3 Separate "Worlds"

```
┌─────────────────────────────────────────────────────────────────┐
│                        YOUR BROWSER                             │
│    React App  (http://localhost:5173)                           │
│    - What you SEE and CLICK                                     │
└─────────────────────┬───────────────────────────────────────────┘
                      │  HTTP Requests (fetch API)
                      │  carrying: JSON data + cookies
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    EXPRESS SERVER (Backend)                      │
│    Node.js App  (http://localhost:5050)                         │
│    - Receives requests, checks who you are, processes logic     │
└─────────────────────┬───────────────────────────────────────────┘
                      │  Mongoose (ODM)
                      │  carrying: JavaScript objects ↔ DB documents
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                    MONGODB ATLAS (Database)                      │
│    Cloud Database  (cluster0.ztig23o.mongodb.net)               │
│    - Permanently stores all users, posts, votes, follows etc.   │
└─────────────────────────────────────────────────────────────────┘
```

Each "world" has ONE job:
- **Frontend** = show things to the user, collect input
- **Backend** = make decisions, enforce rules, talk to database
- **Database** = remember everything permanently

---

## 📁 File Structure — Where Everything Lives

```
CampusPulse/
│
├── client/                        ← FRONTEND (React)
│   ├── src/
│   │   ├── App.jsx                ← Routing + Organisation Publishing Studio
│   │   ├── components/
│   │   │   ├── AuthPages.jsx      ← Login, Registration & Forgot Password pages
│   │   │   ├── Dashboard.jsx      ← 3-column role-aware dashboard shell
│   │   │   └── PostCard.jsx       ← Post rendering (Normal, Poll, Event + media)
│   │   ├── config/
│   │   │   └── api.js             ← Backend URL config
│   │   └── context/
│   │       └── AuthContext.jsx    ← Who is logged in? (global state)
│   ├── .env                       ← VITE_API_URL=http://localhost:5050
│   └── vercel.json                ← Deployment config for Vercel
│
└── server/                        ← BACKEND (Node.js + Express)
    ├── src/
    │   ├── server.js              ← Entry point, starts the server on port 5050
    │   ├── app.js                 ← Plugs in all middleware and routes
    │   ├── config/
    │   │   ├── db.js              ← Connects to MongoDB Atlas
    │   │   ├── cloudinary.js      ← Streams image buffers to/from Cloudinary
    │   │   ├── redis.js           ← Optional Redis client + rate-limit-redis store
    │   │   └── seed.js            ← Creates demo accounts
    │   ├── models/                ← Database "blueprints" (7 models)
    │   │   ├── User.js
    │   │   ├── Organisation.js
    │   │   ├── Post.js
    │   │   ├── Follow.js
    │   │   ├── PollVote.js
    │   │   ├── EventRegistration.js
    │   │   └── PostInteraction.js
    │   ├── controllers/           ← Business logic (what happens when route is hit)
    │   │   ├── authController.js
    │   │   ├── postController.js
    │   │   └── organisationController.js
    │   ├── routes/                ← URL path definitions
    │   │   ├── authRoutes.js
    │   │   ├── postRoutes.js
    │   │   └── organisationRoutes.js
    │   ├── middleware/
    │   │   ├── auth.js            ← "Is this person logged in? What's their role?"
    │   │   ├── upload.js          ← Multer memoryStorage + image type/size validation
    │   │   └── rateLimiter.js     ← Per-IP & per-user HTTP 429 rate limiters
    │   └── utils/
    │       └── token.js           ← JWT token creation helper
    └── .env                       ← Secrets (MONGO_URI, JWT_SECRET, Cloudinary, REDIS_URL)
```

---

## 🗄️ The Database — 7 Collections Explained

MongoDB stores data in **collections** (like tables in Excel). Each row is called a **document**.

### 1. `users` — Students & Admin

```json
{
  "_id": "507f1f77bcf86cd799439011",    ← auto-generated unique ID
  "name": "Diksha Shekhawat",
  "email": "diksha@jklu.edu.in",
  "passwordHash": "$2b$10$xK9...",      ← NEVER the real password, always encrypted
  "role": "student",                     ← "student" or "admin"
  "course": "BTech",
  "enrollmentYear": 2023,
  "passingOutYear": 2027,
  "isActive": true,
  "createdAt": "2026-11-01T10:00:00Z",
  "updatedAt": "2026-11-01T10:00:00Z"
}
```

> **Key rule:** `email` must end with `@jklu.edu.in` for students. Admin can use any email.

---

### 2. `organisations` — Campus Clubs

```json
{
  "_id": "507f1f77bcf86cd799439022",
  "name": "ACM Student Chapter",
  "organisationId": "acm-student-chapter",   ← used to login (like a username)
  "description": "Computing society",
  "category": "Technical",
  "imageUrl": "",
  "passwordHash": "$2b$10$yL8...",
  "mustChangePassword": false,               ← true on first login, false after they change it
  "isActive": true
}
```

---

### 3. `posts` — Everything Published (3 Types in 1 Collection)

**Normal Post:**
```json
{
  "_id": "507f...033",
  "organisationId": "507f...022",    ← which club posted it
  "type": "normal",
  "caption": "Welcome to our annual fest!",
  "imageUrl": "https://res.cloudinary.com/.../image/upload/.../poster.jpg",
  "imagePublicId": "campuspulse/posts/abc123",
  "status": "published",
  "createdAt": "..."
}
```

**Poll Post:**
```json
{
  "type": "poll",
  "caption": "Help us decide the event date",
  "poll": {
    "question": "Which day works best?",
    "options": [
      { "optionId": 1, "text": "Saturday" },
      { "optionId": 2, "text": "Sunday" }
    ]
  }
}
```

**Event Post:**
```json
{
  "type": "event",
  "event": {
    "title": "ACM Annual Hackathon 2026",
    "venue": "Academic Block B - Seminar Hall",
    "startAt": "2026-11-18T10:00:00Z",
    "endAt": "2026-11-18T18:00:00Z",
    "isCancelled": false
  }
}
```

> All 3 types go in **one** `posts` collection. The `type` field tells us which kind it is.

---

### 4. `follows` — Who Follows Which Club

```json
{
  "studentId": "507f...011",         ← the student
  "organisationId": "507f...022",    ← the club they follow
  "createdAt": "..."
}
```

A **unique compound index** means: one student can't follow the same club twice. If they try, MongoDB rejects the duplicate automatically.

---

### 5. `pollvotes` — Who Voted for What

```json
{
  "studentId": "507f...011",
  "postId": "507f...033",
  "optionId": 1,                     ← which option they picked
  "createdAt": "..."
}
```

**Unique index on `{studentId, postId}`** = one vote per student per poll. Enforced at database level.

---

### 6. `eventregistrations` — RSVPs

```json
{
  "studentId": "507f...011",
  "postId": "507f...033",
  "registeredAt": "2026-11-15T09:00:00Z"
}
```

---

### 7. `postinteractions` — Likes & Saves/Bookmarks

```json
{
  "studentId": "507f...011",
  "postId": "507f...033",
  "type": "like"             ← "like" OR "save"
}
```

One document = one like. Another document = one save. **Unique index on `{studentId, postId, type}`** means you can't like the same post twice.

---

## 🔐 HOW LOGIN WORKS — Step by Step

This is the most important thing to understand. Let's trace exactly what happens when a student logs in.

### Step 1 — User fills the form (Frontend)

In `App.jsx`, there's a login form. When submitted:

```javascript
// AuthContext.jsx
const response = await fetch(`${API_BASE_URL}/api/auth/student/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "include",           // ← tells browser: include cookies!
  body: JSON.stringify({ email, password })
});
```

The browser sends an **HTTP POST request** to the backend with:
- The email and password as JSON in the **request body**
- `credentials: include` means "also send/receive cookies"

---

### Step 2 — Backend receives it (`authController.js`)

```
POST /api/auth/student/login
↓
authRoutes.js  →  loginStudent function in authController.js
```

The controller does:
1. **Find the user** by email in MongoDB: `User.findOne({ email })`
2. **Compare the password** using bcrypt:
   ```javascript
   const isMatch = await bcrypt.compare(password, user.passwordHash);
   ```
   bcrypt takes the plain password you typed, re-runs the same hashing algorithm, and checks if it matches the stored hash. **The real password is NEVER stored.**

3. If correct → **create a JWT token**:
   ```javascript
   const token = jwt.sign(
     { id: user._id, role: "student" },   // payload (what's inside the token)
     JWT_SECRET,                           // secret key to sign it
     { expiresIn: "7d" }                   // expires in 7 days
   );
   ```

4. **Send token as an httpOnly cookie**:
   ```javascript
   res.cookie("token", token, {
     httpOnly: true,    // JavaScript on the page CANNOT read this cookie
     secure: false,     // true in production (HTTPS only)
     maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
   });
   ```

5. Return the user data (without password) as JSON response.

---

### Step 3 — Browser stores the cookie automatically

The browser automatically saves the cookie named `token`. On **every future request** to `localhost:5050`, the browser **automatically includes** this cookie — you don't have to do anything.

---

### Step 4 — Session restore on page refresh (`AuthContext.jsx`)

When the React app first loads (or the page is refreshed):

```javascript
// AuthContext.jsx — runs on mount
useEffect(() => {
  fetch(`${API_BASE_URL}/api/auth/me`, {
    credentials: "include"    // sends the stored cookie
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) setUser(data.user);  // restore the session
  });
}, []);
```

The backend's `/api/auth/me` route:
1. Reads the `token` cookie from the request
2. Verifies it with `jwt.verify(token, JWT_SECRET)`
3. Finds the user in MongoDB by the `id` inside the token
4. Returns the user profile

This is how you **stay logged in** even after refreshing the page.

---

### Step 5 — Protected routes check the token

Any backend route that needs authentication uses the `protect` middleware:

```
Student clicks "Like" →
  POST /api/posts/:id/like
  ↓
  protect middleware runs FIRST:
    1. Read token from cookie
    2. jwt.verify(token) → decoded = { id: "507f...011", role: "student" }
    3. User.findById(decoded.id) → finds the actual user in DB
    4. req.user = user, req.role = "student"
    5. next() → continues to the actual like logic
```

If token is missing or expired → **401 Unauthorized** returned immediately.

---

### Where Are Passwords Stored?

```
What you type:    "MyPass@123"
         ↓
     bcrypt.hash("MyPass@123", 10)
         ↓
What's stored:    "$2b$10$xK9mLjqPrXz8nW2vH5tYue..."
```

- **Never** the real password
- bcrypt is a **one-way hash** — you can't reverse it
- The number `10` is the "salt rounds" — how many times the hash is computed (makes brute-force attacks slow)
- The `toJSON()` method on the User model **strips `passwordHash` out** before sending to the frontend — so the password never travels over the network

---

## 🖥️ FRONTEND COMPONENTS — What's Inside `App.jsx`

The entire frontend is in **one file** — `App.jsx` (1771 lines). Here's every component:

```
App.jsx
│
├── <App>                            ← Root: wraps everything in BrowserRouter + AuthProvider
│
├── <Navbar>                         ← Top navigation bar
│   ├── Logo "Campus Pulse"
│   ├── Links change based on role (student/org/admin/guest)
│   └── Logout button
│
├── Routes (React Router)
│   ├── /                            → <HomePage> (redirects based on login state)
│   ├── /register                    → <StudentRegisterPage>
│   ├── /login                       → <LoginPage>
│   ├── /dashboard                   → <StudentDashboard>    (student only)
│   ├── /org/dashboard               → <OrgDashboard>        (organisation only)
│   ├── /org/change-password         → <ChangePasswordPage>  (org, first login)
│   └── /admin/dashboard             → <AdminDashboard>      (admin only)
│
├── <StudentDashboard>               ← Main student experience
│   ├── 4 Tabs:
│   │   ├── [Discover]               ← All posts from all orgs
│   │   ├── [Following]              ← Posts from orgs I follow
│   │   ├── [Clubs]                  ← Club directory with follow/unfollow
│   │   └── [Saved]                  ← My bookmarked posts
│   ├── Upcoming Events Spotlight    ← Green banner at top (Today/Tomorrow/Upcoming)
│   └── <PostCard> for each post     ← Renders differently per type
│       ├── Normal: image + caption
│       ├── Poll: question + option buttons + vote counts
│       └── Event: title + venue + date + RSVP button
│
├── <OrgDashboard>                   ← Organisation experience
│   ├── Create Post form (3 types)
│   └── My Posts list with delete button
│
└── <AdminDashboard>                 ← Admin experience
    └── Create Organisation form
```

---

## 🌊 DATA FLOW — How a Post Appears on Your Feed

Let's trace a post from creation to appearing on a student's screen:

### Publishing (Org side)

```
1. Org fills "Create Post" form in OrgDashboard
2. Clicks "Publish"
3. App.jsx sends:
   POST http://localhost:5050/api/posts
   Headers: { cookie: "token=eyJ..." }
   Body: { type: "event", event: { title: "...", venue: "...", ... } }

4. Backend (postController.js):
   - protect middleware: verifies token → req.user = org account
   - authorize("organisation"): confirms role is org
   - Creates new Post document in MongoDB
   - Returns { success: true, post: {...} }

5. App.jsx updates UI: adds the new post to myPosts list
```

### Reading (Student side)

```
1. Student opens app / clicks "Discover" tab
2. App.jsx sends:
   GET http://localhost:5050/api/posts/feed?tab=discover
   Headers: { cookie: "token=eyJ..." }  ← optional, enriches response

3. Backend (postController.js → getFeed):
   - Gets all posts with status="published"
   - Sorts by newest first (createdAt: -1)
   - For each post: checks if student liked it, saved it, registered for event
   - Returns enriched array: [ { ...post, isLiked: true, isSaved: false, isRegistered: true } ]

4. App.jsx receives the array
5. Maps over it → renders a <PostCard> for each post
6. PostCard checks post.type to decide how to render:
   - type === "normal"  → show image + caption
   - type === "poll"    → show question + voting options
   - type === "event"   → show event details + RSVP button
```

---

## 👍 HOW LIKE/SAVE/VOTE WORK

### Liking a Post

```
Student clicks ❤️ button on a post
↓
App.jsx:
  POST /api/posts/POST_ID/like
  { credentials: "include" }
↓
Backend:
  1. protect: who is this? → studentId
  2. Try to INSERT: PostInteraction { studentId, postId, type: "like" }
  3a. If insert succeeds → liked! return { isLiked: true }
  3b. If duplicate error (already liked) → DELETE that document → return { isLiked: false }
↓
App.jsx:
  Updates the specific card's state
  Button changes: 🤍 → ❤️ (or back)
  Alert appears on THAT card only (not global banner)
```

> **Same pattern for Save (🔖), just `type: "save"` in PostInteraction**

### Voting on a Poll

```
Student clicks "Saturday" option
↓
POST /api/posts/POST_ID/vote
Body: { optionId: 1 }
↓
Backend:
  1. Check: has this student voted before?
     PollVote.findOne({ studentId, postId })
  2a. Already voted → return 400 error
  2b. Not voted → insert PollVote document → return vote counts for all options
↓
App.jsx:
  Shows vote percentages on each option
  Student can't click again (UI disabled)
```

---

## 🔄 THE FULL USER FLOWS

### Flow 1: Student Registration

```
Student opens /register
  → fills: name, email (@jklu.edu.in), password, course, years
  → clicks Register

Frontend → POST /api/auth/student/register
  { name, email, password, course, enrollmentYear, passingOutYear }

Backend (registerStudent):
  1. Validate email ends with @jklu.edu.in
  2. Check: is this email already registered? User.findOne({ email })
  3. Hash password: bcrypt.hash(password, 10) → passwordHash
  4. Create user: User.create({ name, email, passwordHash, role: "student", ... })
  5. Create JWT → set as httpOnly cookie
  6. Return user data (without passwordHash)

Frontend:
  → setUser(data.user) in AuthContext
  → Redirect to /dashboard
```

---

### Flow 2: Organisation First Login

```
Admin creates org with temp password
  → Org gets: organisationId="acm-student-chapter", tempPassword="Club@123"

Org opens /login → selects "Organisation" tab
  → fills: organisationId, password

Frontend → POST /api/auth/organisation/login

Backend:
  1. Find org: Organisation.findOne({ organisationId })
  2. bcrypt.compare(password, org.passwordHash) → match ✅
  3. Create JWT, set cookie
  4. Return { mustChangePassword: true, ... }

Frontend:
  → Sees mustChangePassword: true
  → Forces redirect to /org/change-password (can't go anywhere else)

Org sets new password:
  POST /api/auth/organisation/change-password
  Body: { currentPassword, newPassword }

Backend:
  1. protect + authorize("organisation")
  2. Verify currentPassword again
  3. Hash newPassword → save
  4. Set org.mustChangePassword = false → save
  5. Return success

Frontend → Redirect to /org/dashboard (now full access)
```

---

### Flow 3: Student Browses Events + RSVPs

```
Student opens dashboard → "Discover" tab

GET /api/posts/upcoming-events →
  Backend: finds events where endAt >= now
  Classifies each: "TODAY" / "TOMORROW" / "UPCOMING"
  Returns sorted list

Frontend: Shows green spotlight section at top
  "📅 ACM Annual Hackathon — TODAY — 3:30 PM"

Student scrolls feed, finds the event post
  → Button says "Register"
  → Clicks it

POST /api/posts/POST_ID/register
Backend:
  1. Is event still active? endAt > now → ✅
  2. Already registered? EventRegistration.findOne({ studentId, postId })
     → If yes: DELETE registration → return { isRegistered: false } (cancel)
     → If no: INSERT registration → return { isRegistered: true, registrationCount: 2 }

Frontend:
  Button changes to "✓ Registered (Click to cancel)"
  Card shows: "👥 2 students registered"
```

---

## 🔒 SECURITY LAYERS

| Layer | What it does | Where |
|-------|-------------|-------|
| **Helmet** | Sets 15 security HTTP headers (prevents XSS, clickjacking, MIME sniffing) | `app.js` |
| **Rate Limiting** | Caps per-IP / per-user request rates on auth, password/OTP, action & public routes (returns HTTP `429`) | `middleware/rateLimiter.js`, `config/redis.js` |
| **bcrypt** | Hashes passwords so even if DB is stolen, passwords are safe | `authController.js` |
| **httpOnly cookie** | Frontend JS cannot steal the token (XSS-proof) | `authController.js` cookie config |
| **JWT verification** | Every protected request is verified with the secret key | `middleware/auth.js` |
| **Role check** | Even authenticated users can't do things outside their role | `authorize()` middleware |
| **Upload validation** | Restricts post uploads to JPEG/PNG/WEBP/GIF ≤ 5 MB in memory before streaming to Cloudinary | `middleware/upload.js`, `config/cloudinary.js` |
| **CORS allowlist** | Only your frontend's URL can make requests to the backend | `app.js` |
| **Unique indexes** | Database rejects duplicates (double-vote, double-like) | Each model file |
| **toJSON()** | passwordHash is stripped before any user object is sent over the network | `User.js`, `Organisation.js` |

---

## 🚦 HOW RATE LIMITING WORKS (`express-rate-limit` + `rate-limit-redis`)

Without rate limiting, an attacker could spam `/api/auth/student/login` with thousands of password guesses per second or flood public feeds.

```
Incoming Request
   ↓
app.set("trust proxy", 1)          ← reads real client IP behind Render/Nginx proxies
   ↓
Rate Limiter Middleware (middleware/rateLimiter.js)
   ├─ Keyed by:
   │    • Client IP (ipOnlyKey) on login/register
   │    • "user:<id>" when logged in, else IP (ipOrUserKey) on OTP/actions/public APIs
   ├─ Store:
   │    • RedisStore (rate-limit-redis) if REDIS_URL is set
   │    • Built-in MemoryStore if REDIS_URL is omitted (local dev)
   ↓
Limit exceeded?
   ├─ No  → attaches RateLimit headers & calls next()
   └─ Yes → returns HTTP 429 Too Many Requests:
            { "success": false, "message": "...", "retryAfterSeconds": ... }
```

**Configured Tiers:**
- **`authRateLimiter`** (`10` req / `15 min` per IP): `/api/auth/student/register`, `/api/auth/student/login`, `/api/auth/organisation/login`, `/api/auth/admin/login`
- **`otpRateLimiter`** (`5` req / `15 min` per user/IP): `/api/auth/organisation/change-password` (and OTP/password-recovery routes)
- **`sensitiveActionRateLimiter`** (`30` req / `1 min` per user/IP): post create/delete, poll vote, event RSVP, like, save, follow/unfollow
- **`publicApiRateLimiter`** (`100` req / `15 min` per user/IP): `/api/posts/feed`, `/api/posts/upcoming-events`, `/api/posts/saved`, `/api/posts/my-posts`, `/api/organisations`, `/api/health`

---

## 🖼️ HOW IMAGE UPLOADS WORK (`Multer` + `Cloudinary`)

Organisations can attach images/posters to **Announcement**, **Poll**, and **Event** posts without storing files on the backend server's disk:

1. **Frontend (`App.jsx`):** Validates file type (`JPEG`, `PNG`, `WEBP`, `GIF`) and size (`≤ 5 MB`), shows a live preview, and submits `multipart/form-data`.
2. **Multer (`middleware/upload.js`):** Uses `multer.memoryStorage()` to hold the file in RAM (`req.file.buffer`) and rejects invalid MIME types or files `> 5 MB` with HTTP `400`.
3. **Cloudinary (`config/cloudinary.js`):** After post validation passes, streams the buffer directly to Cloudinary (`campuspulse/posts`) and saves `imageUrl` + `imagePublicId` on the `Post` document.
4. **Cleanup:** Deleting a post also removes the image from Cloudinary using `imagePublicId`.

---

## ⚙️ HOW THE SERVERS START

### Backend startup sequence

```
node server/src/server.js
   ↓
1. Load .env (PORT, MONGO_URI, JWT_SECRET, CLOUDINARY_*, optional REDIS_URL)
2. connectDB() → mongoose.connect(MONGO_URI)
   → "MongoDB Connected: ac-nv0lqmz..."
3. connectRedis() → connects to Redis if REDIS_URL is set (otherwise in-memory store)
4. Import app.js (Helmet, CORS, trust proxy, routes + rate limiters registered)
5. app.listen(5050)
   → "Campus Pulse Server running on: http://localhost:5050"
```

### Frontend startup sequence

```
npm run dev (Vite)
   ↓
1. Read client/.env (VITE_API_URL)
2. Bundle React code
3. Dev server starts at http://localhost:5173
4. Any change to .jsx/.css → instant hot reload
```

---

## 🌐 HOW A COOKIE TRAVELS

```
Browser                              Server
   │                                    │
   │  POST /login { email, password }   │
   │ ──────────────────────────────────▶│
   │                                    │  1. verifies password
   │                                    │  2. creates JWT token
   │                                    │  3. sends back:
   │  200 OK + Set-Cookie: token=eyJ... │
   │◀──────────────────────────────────│
   │                                    │
   │  [browser stores cookie]           │
   │                                    │
   │  GET /api/posts/feed               │
   │  Cookie: token=eyJ...  (auto!)     │
   │ ──────────────────────────────────▶│
   │                                    │  4. reads cookie
   │                                    │  5. jwt.verify() → "student, id=507f..."
   │                                    │  6. finds user in DB
   │  200 OK + [ posts array ]          │
   │◀──────────────────────────────────│
```

The key insight: **you don't manually send the token every time**. The browser does it automatically because it's stored as a cookie with the matching domain.

---

## 📊 Data Summary

| Collection | Purpose | Grows when |
|-----------|---------|-----------|
| `users` | Students + Admin | Student registers |
| `organisations` | Campus clubs | Admin creates org |
| `posts` | All content | Org publishes |
| `follows` | Student↔Club links | Student follows club |
| `pollvotes` | Poll answers | Student votes |
| `eventregistrations` | Event RSVPs | Student RSVPs |
| `postinteractions` | Likes & saves | Student likes/saves |

---

## 🎯 V1 Completion Status

| Phase | Feature | Status |
|-------|---------|--------|
| 1 | Auth (register, login, JWT, session restore) | ✅ Done |
| 2 | Admin creates organisations | ✅ Done |
| 3 | Org dashboard + first-login password change | ✅ Done |
| 4 | Org publishes posts (normal/poll/event) | ✅ Done |
| 5 | Student feed (Discover/Following tabs) + Club directory | ✅ Done |
| 6 | Like, Save, Poll vote, Event RSVP | ✅ Done |
| 7 | Upcoming events spotlight | ✅ Done |
| 8 | Helmet security, centralised API config, deployment prep | ✅ Done |
| 9 | Cloud image/poster uploads (`Multer` + `Cloudinary`) | ✅ Done |
| 10 | Rate limiting (`express-rate-limit` + `rate-limit-redis`, HTTP 429) | ✅ Done |
