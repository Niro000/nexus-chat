const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 10 * 1024 * 1024 // 10MB for audio
});

// Store uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => cb(null, `audio_${Date.now()}.webm`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Track connected users
const users = new Map(); // socketId -> { username, room }
const rooms = new Map(); // roomId -> Set of socketIds

app.use(express.json());
app.use('/uploads', express.static(uploadsDir));
app.use(express.static(path.join(__dirname, 'public')));

// Upload audio endpoint
app.post('/upload-audio', upload.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins with username and room
  socket.on('join', ({ username, room }) => {
    const roomId = room || 'general';
    socket.join(roomId);
    users.set(socket.id, { username, room: roomId });

    if (!rooms.has(roomId)) rooms.set(roomId, new Set());
    rooms.get(roomId).add(socket.id);

    // Send room history (last 50 msgs stored in memory)
    if (!io.roomHistory) io.roomHistory = new Map();
    const history = io.roomHistory.get(roomId) || [];
    socket.emit('history', history);

    // Notify others
    const userList = getUserList(roomId);
    io.to(roomId).emit('user-joined', { username, users: userList });
    console.log(`${username} joined room: ${roomId}`);
  });

  // Text message
  socket.on('message', ({ text, room }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const msg = {
      id: Date.now(),
      type: 'text',
      text,
      username: user.username,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      socketId: socket.id
    };

    saveToHistory(room || user.room, msg);
    io.to(room || user.room).emit('message', msg);
  });

  // Audio message
  socket.on('audio-message', ({ audioUrl, duration, room }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const msg = {
      id: Date.now(),
      type: 'audio',
      audioUrl,
      duration,
      username: user.username,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      socketId: socket.id
    };

    saveToHistory(room || user.room, msg);
    io.to(room || user.room).emit('message', msg);
  });

  // Typing indicator
  socket.on('typing', ({ room, isTyping }) => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.to(room || user.room).emit('typing', { username: user.username, isTyping });
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      const roomId = user.room;
      if (rooms.has(roomId)) rooms.get(roomId).delete(socket.id);
      users.delete(socket.id);
      const userList = getUserList(roomId);
      io.to(roomId).emit('user-left', { username: user.username, users: userList });
      console.log(`${user.username} disconnected`);
    }
  });
});

function getUserList(roomId) {
  const roomUsers = rooms.get(roomId) || new Set();
  return Array.from(roomUsers).map(id => users.get(id)?.username).filter(Boolean);
}

function saveToHistory(roomId, msg) {
  if (!io.roomHistory) io.roomHistory = new Map();
  const history = io.roomHistory.get(roomId) || [];
  history.push(msg);
  if (history.length > 50) history.shift();
  io.roomHistory.set(roomId, history);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
