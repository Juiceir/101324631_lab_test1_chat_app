console.log("CHAT.JS VERSION: 2025-02-11-A");

const socket = io();
let currentRoom = null;
let typingTimeout = null;

socket.on("connect", () => {
    const username = localStorage.getItem('chatUser');
    if (username) {
        socket.emit("registerUser", username);
        console.log("Registered user on connect:", username);
    }
});

$(document).ready(async function () {
    const username = localStorage.getItem('chatUser');
    console.log("chat.js loaded for:", username);

    if (!username) {
        window.location.href = '/views/login.html';
        return;
    }

    $('#currentUser').text(`Logged in as: ${username}`);

    socket.emit('registerUser', username);
    console.log("Sent registerUser for:", username);

    const res = await fetch('/api/rooms');
    const rooms = await res.json();
    rooms.forEach(r => $('#roomSelect').append(`<option value="${r}">${r}</option>`));

    $('#joinBtn').click(function () {
        const room = $('#roomSelect').val();
        if (!room) return;
        socket.emit('joinRoom', { username, room });
        currentRoom = room;
        $('#roomInfo').text(`Current room: ${room}`);
        $('#messages').empty();
    });

    $('#leaveBtn').click(function () {
        socket.emit('leaveRoom');
        currentRoom = null;
        $('#roomInfo').text('Not in any room');
    });

    $('#messageForm').on('submit', function (e) {
        e.preventDefault();
        const text = $('#messageInput').val().trim();
        if (!text || !currentRoom) return;
        socket.emit('groupMessage', { text });
        $('#messageInput').val('');
        socket.emit('stopTyping');
    });

    $('#messageInput').on('input', function () {
        if (!currentRoom) return;
        socket.emit('typing');
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
            socket.emit('stopTyping');
        }, 1000);
    });

    $('#logoutBtn').click(function () {
        localStorage.removeItem('chatUser');
        window.location.href = '/views/login.html';
    });

    socket.on('groupMessage', (msg) => {
        $('#messages').append(
            `<div><strong>${msg.from_user}:</strong> ${msg.message}</div>`
        );
        $('#messages').scrollTop($('#messages')[0].scrollHeight);
    });

    socket.on('systemMessage', (text) => {
        $('#messages').append(`<div class="text-muted"><em>${text}</em></div>`);
    });

    socket.on('typing', ({ username }) => {
        $('#typingIndicator').text(`${username} is typing...`);
    });

    socket.on('stopTyping', () => {
        $('#typingIndicator').text('');
    });

$('#pmSend').click(() => {
    const to_user = $('#pmTo').val().trim();
    const message = $('#pmMessage').val().trim();

    if (!to_user || !message) return;

    socket.emit('privateMessage', { to_user, message });

    $('#pmWindow').append(`
        <div><strong>You → ${to_user}:</strong> ${message}</div>
    `);

    $('#pmWindow').scrollTop($('#pmWindow')[0].scrollHeight);
    $('#pmMessage').val('');
});

socket.on('privateMessage', ({ from_user, message }) => {
    $('#pmWindow').append(`
        <div><strong>${from_user} → You:</strong> ${message}</div>
    `);

    $('#pmWindow').scrollTop($('#pmWindow')[0].scrollHeight);
});
});
