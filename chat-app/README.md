# Nexus Chat App

Real-time chat with voice messages — built with Node.js, Socket.io & WebRTC MediaRecorder.

## Features
- Real-time messaging (Socket.io)
- Voice messages (record & send audio)
- Multiple chat rooms
- Online users list
- Typing indicator
- Message history (last 50 per room)
- Bilingual UI (Arabic / English)

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Start the server
```bash
npm start
```

### 3. Open in browser
```
http://localhost:3000
```

Open in **multiple browser tabs** or share the URL on your local network to chat between users.

## Deployment

### Railway / Render / Fly.io
1. Push to GitHub
2. Connect your repo to Railway or Render
3. Set start command: `node server.js`
4. Deploy — the URL is shareable!

### Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |

## Project Structure
```
chat-app/
├── server.js          # Express + Socket.io backend
├── package.json
├── public/
│   └── index.html     # Full frontend (single file)
└── uploads/           # Audio files (auto-created)
```

## Notes
- Audio messages are stored in `/uploads` on the server
- Messages are kept in memory (restart clears history)
- For production: add a database (MongoDB/PostgreSQL) for persistence
