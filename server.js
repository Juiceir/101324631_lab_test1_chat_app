//Labtest 1
//Jaeden Salandanan 101324631

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/database');
const User = require('./models/User');
const GroupMessage = require('./models/GroupChat');
const PrivateMessage = require('./models/PrivateChat');
const userSockets = new Map();
const app = express();
const server = http.createServer(app);
const io = new Server(server);

connectDB();

app.use(cors());
app.use(express.json());
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/views', express.static(path.join(__dirname, 'views')));

const ROOMS = ['Chat 1', 'Chat 2', 'Chat 3', 'Chat 4', 'Chat 5'];

app.post('/api/signup', async (req, res) => {
    try {
        const { username, firstname, lastname, password } = req.body;
        if (!username || !firstname || !lastname || !password) {
            return res.status(400).json({ msg: 'All fields required' });
        }

        const existing = await User.findOne({ username });
        if (existing) return res.status(400).json({ msg: 'Username already exists' });

        const hash = await bcrypt.hash(password, 10);

        const user = new User({
            username,
            firstname,
            lastname,
            password: hash
        });

        await user.save();
        res.json({ msg: 'Signup successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(400).json({ msg: 'Invalid credentials' });

        res.json({ msg: 'Login success', username: user.username });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server error' });
    }
});

app.get('/api/rooms', (req, res) => {
    res.json(ROOMS);
});

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('registerUser', (username) => {
        socket.data.username = username;
        userSockets.set(username, socket.id);
        console.log("Registered:", username, "→", socket.id);
    });

    socket.on('joinRoom', ({ username, room }) => {
        socket.join(room);
        socket.data.username = username;
        socket.data.room = room;
        socket.to(room).emit('systemMessage', `${username} joined ${room}`);
    });

    socket.on('leaveRoom', () => {
        const { username, room } = socket.data;
        if (room) {
            socket.leave(room);
            socket.to(room).emit('systemMessage', `${username} left ${room}`);
            socket.data.room = null;
        }
    });

    socket.on('groupMessage', async ({ text }) => {
        const { username, room } = socket.data;
        if (!room || !username) return;

        const msg = new GroupMessage({
            from_user: username,
            room,
            message: text
        });
        await msg.save();

        io.to(room).emit('groupMessage', {
            from_user: username,
            room,
            message: text,
            date_sent: msg.date_sent
        });
    });

   socket.on('privateMessage', ({ to_user, message }) => {
    const from_user = socket.data.username;
    const toSocket = userSockets.get(to_user);

    console.log(`PM from ${from_user} → ${to_user} | socket: ${toSocket}`);

    if (!from_user || !to_user || !message) {
        console.warn("Invalid privateMessage payload:", { from_user, to_user, message });
        return;
    }

    if (toSocket) {
        io.to(toSocket).emit('privateMessage', {
            from_user,
            message
        });
    }

    const pm = new PrivateMessage({
        from_user,
        to_user,
        message
    });

    pm.save().catch(err => {
        console.error("Failed to save private message:", err);
    });
});

    socket.on('typing', () => {
        const { username, room } = socket.data;
        if (!room) return;
        socket.to(room).emit('typing', { username });
    });

    socket.on('stopTyping', () => {
        const { username, room } = socket.data;
        if (!room) return;
        socket.to(room).emit('stopTyping', { username });
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        if (socket.data.username) {
            userSockets.delete(socket.data.username);
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
