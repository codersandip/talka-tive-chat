# 📖 Talk-A-Tive — Technical Documentation

> This document covers the full architecture, data models, socket events, UI design system, and bug history of the Talk-A-Tive chat application.

---

## 📌 System Architecture

```
┌─────────────────────┐        WebSocket / HTTP
│   React Frontend    │ ◄─────────────────────────► Node.js + Express API
│   (Vite, port 5173) │                              │
└─────────────────────┘                              ├── MongoDB (Persistence)
                                                     ├── Redis (Pub/Sub Scaling)
                                                     └── /uploads (File Storage)
```

---

## 🗂 Project File Structure

```
Chat/
├── client/
│   └── src/
│       ├── components/
│       │   ├── Authentication/
│       │   │   ├── Login.jsx           # Login form with Enter key support
│       │   │   ├── Signup.jsx          # Registration form
│       │   │   └── ProfileModal.jsx    # Avatar upload + Logout
│       │   └── Chat/
│       │       ├── SingleChat.jsx      # Core chat view: messages, send, media
│       │       ├── ChatList.jsx        # Sidebar chat list + New Group modal
│       │       └── SideDrawer.jsx      # Global search user drawer + Navbar
│       ├── Context/
│       │   └── ChatProvider.jsx        # Global state (user, chats, theme)
│       ├── Pages/
│       │   ├── HomePage.jsx            # Login / Signup page
│       │   └── ChatPage.jsx            # Main chat layout
│       ├── App.jsx                     # Router + provider setup
│       └── App.css                     # Full design system (CSS variables, animations)
│
├── server/
│   ├── config/
│   │   ├── db.js                       # MongoDB connection
│   │   └── redis.js                    # Redis client setup
│   ├── middleware/
│   │   ├── auth.js                     # JWT protect middleware
│   │   └── upload.js                   # Multer config (100MB, image/video/audio/doc)
│   ├── models/
│   │   ├── User.js                     # User schema
│   │   ├── Chat.js                     # Chat schema
│   │   └── Message.js                  # Message schema
│   ├── routes/
│   │   ├── auth.js                     # /api/auth (login, register)
│   │   ├── chat.js                     # /api/chat (CRUD + group ops)
│   │   ├── message.js                  # /api/message (send, fetch, react, read)
│   │   └── user.js                     # /api/user (search, profile update)
│   ├── socket/
│   │   └── socket.js                   # All Socket.io event handlers
│   └── server.js                       # Express app entry point
│
├── doc/
│   ├── doc.md                          # This file — full technical docs
│   └── README.md                       # Condensed project summary
├── docker-compose.yml
└── README.md                           # Root README (GitHub-facing)
```

---

## 💾 Database Schema

### User Model (`models/User.js`)
```js
{
  name:      String,       // Display name
  email:     String,       // Unique login email
  password:  String,       // bcrypt hashed
  avatar:    String,       // URL to profile picture
  isOnline:  Boolean,      // Live online status
  lastSeen:  Date          // Set on disconnect
}
```

### Chat Model (`models/Chat.js`)
```js
{
  chatName:    String,     // Group name or "sender" for 1-to-1
  isGroupChat: Boolean,
  users:       [User],     // Participants
  latestMessage: Message,  // For preview in sidebar
  groupAdmin:  User        // Group creator / admin
}
```

### Message Model (`models/Message.js`)
```js
{
  sender:    User,         // Who sent
  content:   String,       // Text content (optional if file)
  chat:      Chat,
  readBy:    [User],       // Users who have read the message
  fileUrl:   String,       // URL to uploaded file (optional)
  fileType:  String,       // "image" | "video" | "audio" | "file"
  reactions: [
    { emoji: String, user: User }
  ],
  timestamps: true
}
```

---

## 📡 REST API Reference

### Auth — `/api/auth`
| Method | Route | Body | Description |
|--------|-------|------|-------------|
| POST | `/register` | `{ name, email, password }` | Register user, returns JWT |
| POST | `/login` | `{ email, password }` | Login, returns JWT |

### User — `/api/user`
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | Get all users or search by `?search=` |
| PUT | `/profile` | Upload new avatar (multipart form) |

### Chat — `/api/chat`
| Method | Route | Body | Description |
|--------|-------|------|-------------|
| POST | `/` | `{ userId }` | Access or create 1-to-1 chat |
| GET | `/` | — | Fetch all chats for logged-in user |
| POST | `/group` | `{ name, users: JSON[] }` | Create group chat (min 2 users) |
| PUT | `/rename` | `{ chatId, chatName }` | Rename group |
| PUT | `/groupadd` | `{ chatId, userId }` | Add member to group |
| PUT | `/groupremove` | `{ chatId, userId }` | Remove member from group |

### Message — `/api/message`
| Method | Route | Body | Description |
|--------|-------|------|-------------|
| POST | `/` | `{ chatId, content?, file? }` | Send message (multipart) |
| GET | `/:chatId` | — | Fetch all messages for a chat |
| PUT | `/:chatId/read` | — | Mark all unread messages as read |
| POST | `/reaction` | `{ messageId, emoji }` | Toggle emoji reaction |

---

## 🔌 Socket.io Event Reference

### Client → Server
| Event | Payload | Action |
|-------|---------|--------|
| `setup` | `user` | Join personal room, set online |
| `join chat` | `chatId` | Join chat room |
| `new message` | `messageObj` | Broadcast to other users in chat |
| `typing` | `chatId` | Notify others user is typing |
| `stop typing` | `chatId` | Notify others user stopped |
| `read_message` | `{ chatId, userId }` | Notify read status update |
| `message_reaction` | `{ chatId, messageId, reactions }` | Sync reaction update |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `connected` | — | Confirms socket setup complete |
| `message recieved` | `messageObj` | New incoming message |
| `typing` | `chatId` | Someone is typing |
| `stop typing` | `chatId` | Someone stopped typing |
| `message_read_update` | `{ chatId, userId }` | Read receipt update |
| `reaction_update` | `{ messageId, reactions }` | Reaction sync |
| `user_online` | `userId` | User came online |
| `user_offline` | `userId` | User went offline |

---

## 🎨 UI Design System

### CSS Variables (`App.css` `:root`)
| Variable | Dark Mode | Light Mode | Purpose |
|----------|-----------|------------|---------|
| `--primary` | `#00e676` | `#10b981` | Brand green (buttons, borders) |
| `--accent` | `#6366f1` | `#4f46e5` | Indigo accent |
| `--msg-sent` | `#6366f1` | `#4f46e5` | Sent message bubble colour |
| `--msg-sent-text` | `#ffffff` | `#ffffff` | Sent bubble text |
| `--msg-recieved` | `#334155` | `#ffffff` | Received bubble colour |
| `--bg-dark` | `#0f172a` | `#f8fafc` | Page background |
| `--bg-sidebar` | `#1e293b` | `#ffffff` | Sidebar background |
| `--bg-chat` | `#0b1120` | `#f1f5f9` | Chat area background |
| `--glass-bg` | `rgba(30,41,59,0.7)` | `rgba(255,255,255,0.8)` | Glassmorphism panels |
| `--shadow` | Multi-layer dark | Multi-layer light | Elevation system |

### Key Animations
| Class / Keyframe | Effect |
|-----------------|--------|
| `messageAppear` | Messages slide up + fade in on arrival |
| `slideInLeft` | Search drawer slides in from left |
| `scaleIn` | New Group modal pops in from center |
| `float` | Talk-A-Tive logo floats on empty state |
| `spin` | CSS loading spinner |
| `slideUpMenu` | Attachment menu slides up |
| `fadeIn` | Overlay fade-ins |

### Font Stack
```css
font-family: 'Outfit', 'Inter', system-ui, -apple-system, sans-serif;
```

---

## 📎 File Upload Configuration (`middleware/upload.js`)

| Setting | Value |
|---------|-------|
| Max file size | 100 MB |
| Accepted types | `image/*`, `video/*`, `audio/*`, `.pdf`, `.doc`, `.docx`, `.zip` |
| Storage | Local disk (`server/uploads/`) |
| File served at | `http://localhost:5000/uploads/<filename>` |
| Field name | `file` |

---

## 🐛 Bug Fixes Log

| Fix | File | Description |
|-----|------|-------------|
| Auth guard activated | `ChatProvider.jsx` | `navigate("/")` was commented out — anyone could visit `/chats` without logging in |
| Enter key on login | `Login.jsx` | `onKeyDown` added to all inputs |
| Enter key on signup | `Signup.jsx` | `onKeyDown` added to all inputs |
| API error crash | `Login.jsx`, `Signup.jsx` | `error.response.data.message` would throw if server was unreachable; fixed with optional chaining |
| Message identity bug | `SingleChat.jsx` | `m.sender._id === user._id` compared ObjectId to string — all messages appeared as "received"; fixed with `.toString()` |
| Broken loader | `SingleChat.jsx` | Text "Loading..." was placed inside a CSS spinner div; now correctly separated |
| Typo in error message | `Login.jsx` | "Please polyfill all the fields" → "Please fill all the fields" |
| Typo "Occured" | `Login.jsx`, `Signup.jsx` | Fixed to "Occurred" in all alert messages |
| Hardcoded colors | `SingleChat.jsx` | Online status and typing indicator used hardcoded hex — now uses CSS variables |
| Missing drawer CSS | `App.css` | `.drawer`, `.drawer-header`, `.drawer-body`, `.search-box` had no styles — added full design |
| New Group non-functional | `ChatList.jsx` | Button existed but had no logic; added full group creation modal with live user search, member tags, and API call |
| Attachment message preview | `ChatList.jsx` | `latestMessage.content` would crash if message was file-only; now shows "📎 Attachment" fallback |
| `background-clip` compatibility | `App.css` | Added standard `background-clip: text` alongside `-webkit-background-clip` for cross-browser gradient text |

---

## 🚀 Running the Application

### Development
```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

### Docker
```bash
docker-compose up -d --build
```

### Environment Variables
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/chat_app
JWT_SECRET=your_secret_key_here
REDIS_URL=redis://localhost:6379
CLIENT_URL=http://localhost:5173
```

---

## 🔒 Security Checklist

- [x] Passwords hashed with **bcrypt**
- [x] Routes protected with **JWT middleware**
- [x] Auth guard — unauthenticated page access redirected to login
- [x] File types validated on server (MIME type + extension)
- [x] File size capped at **100MB**
- [x] CORS restricted to `CLIENT_URL` env variable
- [ ] Rate limiting *(planned)*
- [ ] Helmet.js headers *(planned)*
- [ ] End-to-End Encryption *(planned)*

---

## 🧠 Planned Upgrades

- [ ] WebRTC Video / Voice Calls
- [ ] Push Notifications (Firebase FCM)
- [ ] Message forwarding
- [ ] End-to-End Encryption
- [ ] Kubernetes Deployment
- [ ] Message pinning in group chats
- [ ] Story / Status feature