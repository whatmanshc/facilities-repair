function escapeHtml(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

async function loadMyRequests() {
  const out = await bridgeCall('listRequests', {});
  const list = document.getElementById('requestList');
  if (!out.success) { list.innerHTML = '<div class="status error">' + escapeHtml(out.error || 'โหลดไม่สำเร็จ') + '</div>'; return; }
  const rows = out.data || [];
  document.getElementById('statTotal').textContent = rows.length;
  document.getElementById('statOpen').textContent = rows.filter(r => ['รับเรื่อง','ตรวจสอบ'].includes(r.status)).length;
  document.getElementById('statWork').textContent = rows.filter(r => r.status === 'กำลังซ่อม').length;
  document.getElementById('statDone').textContent = rows.filter(r => r.status === 'เสร็จ').length;
  document.getElementById('userLine').textContent = currentUser().email;
  if (!rows.length) { list.innerHTML = '<div class="status">ยังไม่มีรายการ</div>'; return; }
  list.innerHTML = rows.map(r => `
    <div class="card">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;">
        <strong>${escapeHtml(r.request_id)}</strong><span class="chip">${escapeHtml(r.status)}</span>
      </div>
      <p>${escapeHtml(r.building)} / ชั้น ${escapeHtml(r.floor)} / ห้อง ${escapeHtml(r.room)}</p>
      <p>${escapeHtml(r.category)} - ${escapeHtml(r.item)}</p>
      <p>${escapeHtml(r.detail)}</p>
      <p>ความเร่งด่วน: ${escapeHtml(r.urgency)}</p>
      <div class="timeline"><div class="timeline-item">อัปเดต: ${escapeHtml(r.updated_at || r.created_at || '')}</div>${r.note ? `<div class="timeline-item">หมายเหตุ: ${escapeHtml(r.note)}</div>` : ''}</div>
    </div>
  `).join('');
}

async function submitRequest(event) {
  event.preventDefault();
  const user = currentUser();
  const payload = {
    requester_name: user.name || user.email,
    building: document.getElementById('building').value.trim(),
    floor: document.getElementById('floor').value.trim(),
    room: document.getElementById('room').value.trim(),
    category: document.getElementById('category').value,
    item: document.getElementById('item').value.trim(),
    detail: document.getElementById('detail').value.trim(),
    urgency: document.getElementById('urgency').value,
    photo_url: document.getElementById('photoUrl').value.trim()
  };
  const out = await bridgeCall('addRequest', payload);
  const msg = document.getElementById('formMsg');
  msg.textContent = out.success ? 'ส่งเรื่องเรียบร้อย' : (out.error || 'ส่งไม่สำเร็จ');
  msg.className = 'status ' + (out.success ? 'success' : 'error');
  if (out.success) {
    document.getElementById('requestForm').reset();
    await loadMyRequests();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  requireLogin(user => {
    document.getElementById('userLine').textContent = user.email;
    const form = document.getElementById('requestForm');
    if (form) form.addEventListener('submit', submitRequest);
    const refresh = document.getElementById('refreshBtn');
    if (refresh) refresh.addEventListener('click', loadMyRequests);
    loadMyRequests();
  });
});