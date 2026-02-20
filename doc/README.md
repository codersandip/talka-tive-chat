# 💬 Talk-A-Tive — Real-Time Chat Application

> Production-ready real-time chat system with a premium modern UI. Built with React, Node.js, Socket.io, and MongoDB.

---

## ✅ Live Capabilities

| Feature | |
|---------|---|
| One-to-One Private Chat | ✅ |
| Group Chat (Create, Search Members, Manage) | ✅ |
| Real-Time Messaging (Socket.io) | ✅ |
| Typing Indicators | ✅ |
| Online / Offline Presence | ✅ |
| Read Receipts | ✅ |
| Emoji Reactions on Messages | ✅ |
| File Sharing (Image, Video, Audio, Document — up to 100MB) | ✅ |
| Drag & Drop File Upload | ✅ |
| Image Lightbox (Zoom, Rotate, Download) | ✅ |
| Message Search within Chat | ✅ |
| Dark / Light Theme | ✅ |
| Profile & Avatar Management | ✅ |
| Redis Horizontal Scaling | ✅ |
| Dockerized Deployment | ✅ |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 (Vite), React Router v6, Vanilla CSS |
| Backend | Node.js, Express |
| Real-Time | Socket.io |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| File Uploads | Multer |
| Scaling | Redis + @socket.io/redis-adapter |
| DevOps | Docker + Docker Compose |

---

## 🏗 Architecture

```
React Client (Vite)
       │
       │  HTTP/REST + WebSocket
       ▼
Node.js + Express
       │
       ├── MongoDB   (messages, users, chats)
       ├── Redis     (pub/sub for multi-instance scaling)
       └── /uploads  (local file storage)
```

---

## 📂 Project Structure

```
Chat/
├── client/        # React Frontend (Vite)
├── server/        # Node.js Backend (Express + Socket.io)
├── doc/           # Technical documentation
├── docker-compose.yml
└── README.md
```

---

## 🔐 Security

- JWT-based route authentication
- Auth guard — unauthenticated access redirects to login
- Password hashing via bcrypt
- CORS restricted to trusted origin
- File type + size validation on server
- Role-based group admin control

---

## ⚡ Real-Time Highlights

- Room-based socket architecture per chat
- Live presence tracking (`isOnline` + `lastSeen`)
- Typing broadcast to chat room only
- Read receipts synced via socket events
- Emoji reactions synced across all participants in real-time
- Redis Pub/Sub adapter for multi-server scaling

---

## 🐳 DevOps Ready

- Fully Dockerized (frontend + backend + MongoDB + Redis)
- One-command deploy: `docker-compose up -d --build`
- Environment-variable driven configuration
- Horizontal scaling compatible

---

## 🚀 Running Locally

```bash
# Backend
cd server && npm run dev

# Frontend
cd client && npm run dev
```

**Frontend:** `http://localhost:5173`  
**Backend API:** `http://localhost:5000`

### `.env` (server directory)

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/chat_app
JWT_SECRET=your_secret_here
REDIS_URL=redis://localhost:6379
CLIENT_URL=http://localhost:5173
```

---

## 📈 Why This Project Stands Out

- Real-time system design with Socket.io at scale
- Premium UI using CSS design tokens, glassmorphism, and micro-animations
- Fully tested — known bugs identified and resolved
- Clean modular backend with separation of concerns
- Multi-media file support (image, video, audio, documents)
- Comprehensive technical documentation

---

## 🧠 Planned Upgrades

- WebRTC Video/Voice Calls
- Push Notifications (Firebase FCM)
- End-to-End Encryption
- Message pinning and forwarding
- Kubernetes deployment

---

## 👨‍💻 Author

**Sandip Tawhare** — Full Stack Developer

---

## 📖 Documentation

See [`doc/doc.md`](./doc/doc.md) for the full technical reference including API endpoints, socket events, data models, design system, and bug fix history.

---

## ⭐ If You Like This Project

Give it a star ⭐ and feel free to fork!