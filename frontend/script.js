const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
}

const API_BASE = 'http://localhost:3000/api';
let selectedRole = 'user';

const roleButtons = document.querySelectorAll('.role-btn');
roleButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    roleButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedRole = btn.dataset.role;
  });
});

const loginForm = document.getElementById('login-form');
const errorText = document.getElementById('auth-error');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorText.textContent = '';

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const endpoint = selectedRole === 'staff' ? '/auth/staff-login' : '/auth/login';

  try {
    const res = await fetch(API_BASE + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      errorText.textContent = data.error || 'Login failed';
      return;
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('role', data.role);
    localStorage.setItem('name', data.name);

    window.location.href = 'dashboard.html';
  } catch (err) {
    errorText.textContent = 'Could not reach the server';
  }
});

document.getElementById('show-register').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('login-form').style.display = 'none';
  document.getElementById('login-switch').style.display = 'none';
  document.querySelector('.role-toggle').style.display = 'none';
  document.getElementById('register-form').style.display = 'flex';
  document.getElementById('register-switch').style.display = 'block';
});

document.getElementById('show-login').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('register-switch').style.display = 'none';
  document.querySelector('.role-toggle').style.display = 'flex';
  document.getElementById('login-form').style.display = 'flex';
  document.getElementById('login-switch').style.display = 'block';
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;

  try {
    const res = await fetch(API_BASE + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone: '', address: '', user_type: 'Student' })
    });
    const data = await res.json();
    if (!res.ok) {
      errorText.textContent = data.error || 'Registration failed';
      return;
    }
    alert('Account created! Please sign in.');
    document.getElementById('show-login').click();
  } catch (err) {
    errorText.textContent = 'Could not reach the server';
  }
});

const themeSwitch = document.getElementById('theme-switch');
if (themeSwitch) {
  themeSwitch.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    }
  });
}