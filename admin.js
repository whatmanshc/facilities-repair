function escapeHtml(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

let allRows = [];

async function loadAllRequests() {
  const out = await bridgeCall('listRequests', {});
  allRows = out.success ? out.data : [];
  renderRows();
}

function renderRows() {
  const statusFilter = document.getElementById('statusFilter').value;
  const q = document.getElementById('searchBox').value.trim().toLowerCase();
  const filtered = allRows.filter(r => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (!q) return true;
    return [r.request_id, r.requester_email, r.room, r.building, r.item, r.detail].some(v => String(v || '').toLowerCase().includes(q));
  });
  const tbody = document.getElementById('requestRows');
  tbody.innerHTML = filtered.map(r => `
    <tr>
      <td>${escapeHtml(r.request_id)}</td>
      <td>${escapeHtml(r.requester_email)}</td>
      <td>${escapeHtml(r.building)} ${escapeHtml(r.floor)} ${escapeHtml(r.room)}</td>
      <td>${escapeHtml(r.category)} / ${escapeHtml(r.item)}</td>
      <td>${escapeHtml(r.urgency)}</td>
      <td><span class="chip">${escapeHtml(r.status)}</span></td>
      <td>
        <select data-row="${r.row}" data-version="${escapeHtml(r.version)}" class="statusSelect">
          ${['รับเรื่อง','ตรวจสอบ','กำลังซ่อม','รออะไหล่/ข้อมูล','เสร็จ','ยกเลิก'].map(s => `<option value="${s}" ${s===r.status?'selected':''}>${s}</option>`).join('')}
        </select>
        <input class="assignInput" data-row="${r.row}" placeholder="ผู้รับผิดชอบ" value="${escapeHtml(r.assignee || '')}" />
      </td>
      <td><textarea class="noteInput" data-row="${r.row}" placeholder="หมายเหตุ">${escapeHtml(r.note || '')}</textarea></td>
      <td>
        <button class="primary saveBtn" data-row="${r.row}">บันทึก</button>
        <button class="secondary historyBtn" data-id="${escapeHtml(r.request_id)}">ประวัติ</button>
      </td>
    </tr>
  `).join('');

  document.querySelectorAll('.saveBtn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const row = Number(btn.dataset.row);
      const source = allRows.find(r => r.row === row);
      const status = document.querySelector(`.statusSelect[data-row="${row}"]`).value;
      const assignee = document.querySelector(`.assignInput[data-row="${row}"]`).value.trim();
      const note = document.querySelector(`.noteInput[data-row="${row}"]`).value.trim();
      const out = await bridgeCall('updateRequest', { row, expectedVersion: source.version, status, assignee, note });
      const msg = document.getElementById('adminMsg');
      msg.textContent = out.success ? 'บันทึกแล้ว' : (out.error || 'บันทึกไม่สำเร็จ');
      msg.className = 'status ' + (out.success ? 'success' : 'error');
      if (out.success) await loadAllRequests();
    });
  });

  document.querySelectorAll('.historyBtn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const out = await bridgeCall('getAudit', { request_id: btn.dataset.id });
      const panel = document.getElementById('auditPanel');
      if (!out.success) { panel.textContent = out.error || 'โหลดประวัติไม่สำเร็จ'; panel.className = 'status error'; return; }
      if (!out.data.length) { panel.textContent = 'ยังไม่มีประวัติ'; panel.className = 'status'; return; }
      panel.className = 'status';
      panel.innerHTML = out.data.map(a => `<div class="timeline-item">${escapeHtml(a.created_at)}: ${escapeHtml(a.actor_email)} ${escapeHtml(a.action)} ${escapeHtml(a.from_status)} -> ${escapeHtml(a.to_status)} ${escapeHtml(a.note || '')}</div>`).join('');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  requireLogin(user => {
    if (user.email !== 'whatman@shc.ac.th') {
      document.body.innerHTML = '<div class="shell"><div class="card status error">เฉพาะผู้ดูแลระบบเท่านั้น</div></div>';
      return;
    }
    document.getElementById('refreshBtn').addEventListener('click', loadAllRequests);
    document.getElementById('statusFilter').addEventListener('change', renderRows);
    document.getElementById('searchBox').addEventListener('input', renderRows);
    loadAllRequests();
  });
});