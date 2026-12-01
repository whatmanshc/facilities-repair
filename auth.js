const BRIDGE_ORIGIN = 'https://script.google.com';
let bridgeReady = false;
const bridgeQueue = [];

function bridgeCall(action, payload) {
  return new Promise((resolve, reject) => {
    const id = 'req-' + Math.random().toString(36).slice(2);
    const handler = (event) => {
      if (event.origin !== BRIDGE_ORIGIN) return;
      if (!event.data || event.data.id !== id) return;
      window.removeEventListener('message', handler);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(event.data.result);
    };
    window.addEventListener('message', handler);
    const send = () => document.getElementById('bridge').contentWindow.postMessage({ id, action, args: [payload || {}] }, BRIDGE_ORIGIN);
    if (bridgeReady) send();
    else bridgeQueue.push(send);
    setTimeout(() => { window.removeEventListener('message', handler); reject(new Error('bridge timeout')); }, 15000);
  });
}

window.addEventListener('message', (event) => {
  if (event.origin !== BRIDGE_ORIGIN) return;
  if (event.data && event.data.type === 'bridge-ready') {
    bridgeReady = true;
    bridgeQueue.splice(0).forEach(fn => fn());
  }
});

function requireLogin(callback) {
  bridgeCall('getCurrentUser', {}).then(user => {
    if (!user.success) { document.body.innerHTML = '<div class="shell"><div class="card status error">เข้าสู่ระบบไม่สำเร็จ</div></div>'; return; }
    window.currentUser = user;
    callback(user);
  }).catch(err => {
    document.body.innerHTML = '<div class="shell"><div class="card status error">' + (err.message || 'เข้าสู่ระบบไม่สำเร็จ') + '</div></div>';
  });
}

function currentUser() { return window.currentUser || { email: '', name: '', isAdmin: false }; }
function signOut() { window.location.replace('index.html'); }