# ⚡ SyncUp — Realtime Coaching Feed

A full-stack realtime coaching feed application built with:
- **Backend**: Node.js + Express + MongoDB + Redis + Socket.IO
- **Frontend**: Next.js + Socket.IO Client

---

## 📁 Project Structure

```
syncup/
├── backend/
│   ├── models/
│   │   └── Feed.js          # MongoDB schema
│   ├── routes/
│   │   └── feed.js          # GET /feed and POST /feed
│   ├── utils/
│   │   └── cache.js         # Redis cache helpers
│   ├── server.js            # Express + Socket.IO server
│   ├── .env.example         # Environment variables template
│   └── package.json
│
└── frontend/
    ├── pages/
    │   ├── _app.js          # Global layout + Navbar
    │   ├── index.js         # Home page — shows feeds + realtime updates
    │   └── admin.js         # Admin page — add new feed posts
    ├── hooks/
    │   └── useSocket.js     # Socket.IO hook (reconnect + dedup)
    ├── styles/
    │   └── globals.css      # Global styles
    ├── .env.local.example   # Frontend env template
    └── package.json
```

---

## 🚀 Setup & Run

### Prerequisites
- Node.js v18+
- MongoDB running locally on port 27017
- Redis running locally on port 6379

### 1. Start MongoDB
```bash
mongod
```

### 2. Start Redis
```bash
redis-server
```

### 3. Backend Setup
```bash
cd backend
npm install
cp .env.example .env    # Edit .env if needed
npm run dev             # Starts on http://localhost:4000
```

### 4. Frontend Setup
```bash
cd frontend
npm install
cp .env.local.example .env.local   # Edit if needed
npm run dev             # Starts on http://localhost:3000
```

---

## 🔗 API Endpoints

| Method | URL        | Description                    |
|--------|------------|--------------------------------|
| GET    | /feed      | Get all feeds (Redis cached)   |
| POST   | /feed      | Create a new feed post         |
| GET    | /health    | Server health check            |

### POST /feed — Request Body
```json
{
  "title": "5 habits for peak performance",
  "content": "Start your day with...",
  "author": "coach_priya",
  "category": "motivation"
}
```

Categories: `general`, `motivation`, `tip`, `announcement`, `milestone`

---

## ⚡ How Realtime Works

1. User opens Home page → connects to Socket.IO server
2. Admin submits a new feed → POST /feed saves to MongoDB
3. Server **emits** `new_feed` event via Socket.IO
4. All connected clients receive the event instantly
5. Home page prepends the new card **without any page refresh**

---

## ✅ Bonus Features Implemented

| Feature | Where |
|---|---|
| Auto-reconnect on disconnect | `hooks/useSocket.js` — socket.io reconnection options |
| Duplicate event prevention | `hooks/useSocket.js` — `seenIds` Set guards against duplicate `new_feed` events |
| Loading state | `pages/index.js` — spinner while fetching |
| Error state | `pages/index.js` — user-friendly error message |
| Toast notification | `pages/index.js` — pops up when new feed arrives |
| Graceful Redis fallback | `utils/cache.js` — app works even if Redis is down |

---

## 🏗️ Architecture Notes (Scalability)

- **Redis TTL**: Cache expires every 60 seconds; invalidated immediately on new post
- **Socket.IO rooms**: Can be extended to use rooms per coach/group
- **Horizontal scaling**: Use Redis adapter (`@socket.io/redis-adapter`) to sync Socket.IO across multiple Node instances
- **DB indexing**: Add index on `createdAt` for faster sorting at scale
