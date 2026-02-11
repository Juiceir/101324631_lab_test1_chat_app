$('#signupForm').on('submit', async function (e) {
    e.preventDefault();

    const username = $('#username').val().trim();
    const firstname = $('#firstname').val().trim();
    const lastname = $('#lastname').val().trim();
    const password = $('#password').val().trim();

    const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, firstname, lastname, password })
    });

    const data = await res.json();
    if (res.ok) {
        alert('Signup successful. Please login.');
        window.location.href = '/views/login.html';
    } else {
        alert(data.msg || 'Signup failed');
    }
});
