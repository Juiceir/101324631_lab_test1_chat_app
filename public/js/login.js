$('#loginForm').on('submit', async function (e) {
    e.preventDefault();

    const username = $('#username').val().trim();
    const password = $('#password').val().trim();

    const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (res.ok) {
        localStorage.setItem('chatUser', data.username);
        window.location.href = '/public/chat.html';
    } else {
        alert(data.msg || 'Login failed');
    }
});
