const API_URL = 'https://script.google.com/macros/s/AKfycbyexk1rRl6tV6k44rrtD8Ikwf2t1G8qW4u8D3kqoBAC5UzpBtnMCTBiulvuCjMaBGD3/exec';
const CLIENT_ID = '1083917668843-6mbdkj7h7qs38h1mur3vbh3fbde2jh0t.apps.googleusercontent.com';
let authToken = window.name || '';

function handleCredentialResponse(response) {
  const payload = JSON.parse(atob(response.credential.split('.')[1]));
  const email = String(payload.email || '').toLowerCase();
  if (!email.endsWith('@shc.ac.th')) {
    showLoginMessage('อนุญาตเฉพาะบัญชี @shc.ac.th เท่านั้น', 'error');
    return;
  }
  authToken = response.credential;
  window.name = authToken;
  window.location.replace('user.html');
}

function showLoginMessage(text, type) {
  const el = document.getElementById('loginMsg');
  if (!el) return;
  el.textContent = text;
  el.className = 'status ' + (type || '');
}

function signOut() {
  authToken = '';
  window.name = '';
  window.location.replace('index.html');
}

function requireLogin(callback) {
  if (!authToken && window.name) authToken = window.name;
  if (!authToken) {
    window.location.replace('index.html');
    return;
  }
  fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'currentUser', idToken: authToken })
  }).then(r => r.json()).then(user => {
    if (!user || !user.success) {
      document.body.innerHTML = '<div class="shell"><div class="card status error">เข้าสู่ระบบไม่สำเร็จ</div></div>';
      return;
    }
    window.currentUser = Object.assign({}, user, { token: authToken });
    callback(window.currentUser);
  }).catch(err => {
    document.body.innerHTML = '<div class="shell"><div class="card status error">' + (err.message || 'เข้าสู่ระบบไม่สำเร็จ') + '</div></div>';
  });
}

function currentUser() { return window.currentUser || { email: '', name: '', isAdmin: false, token: authToken }; }