const SPREADSHEET_ID = '1P2ygVUuji7xnfk3O9D9xCjv_IQa6dqIyCJBQBIw8GQY';
const REQUEST_SHEET = 'Requests';
const AUDIT_SHEET = 'Audit';
const ADMINS = ['whatman@shc.ac.th', 'wilawan_c@shc.ac.th'];
// E=building(อาคาร), F=room(สถานที่/ห้อง), G=floor
const REQUEST_HEADERS = ['request_id','created_at','requester_email','requester_name','building','room','floor','category','item','detail','urgency','photo_url','status','assignee','note','updated_at','version','phone'];
const AUDIT_HEADERS = ['audit_id','request_id','actor_email','action','from_status','to_status','note','created_at'];
const WORK_TYPES = {
  'น้ำ': ['ก๊อกน้ำ', 'ท่อน้ำรั่ว', 'สุขภัณฑ์', 'อ่างล้างหน้า', 'ปั๊มน้ำ', 'อื่นๆ'],
  'ไฟ': ['หลอดไฟ', 'สวิตช์', 'ปลั๊ก', 'เบรกเกอร์', 'พัดลม', 'อื่นๆ'],
  'แอร์': ['ไม่เย็น', 'ไม่ทำงาน', 'น้ำหยด', 'มีเสียงดัง', 'รีโมท', 'อื่นๆ'],
  'อื่นๆ': ['ประตู/หน้าต่าง', 'ฝ้า/ผนัง/พื้น', 'ทำความสะอาด', 'เฟอร์นิเจอร์', 'อื่นๆ']
};
const URGENCIES = ['ปกติ', 'ด่วน', 'ด่วนมาก'];
const STATUSES = ['รับเรื่อง', 'ตรวจสอบ', 'กำลังซ่อม', 'รออะไหล่/ข้อมูล', 'เสร็จ', 'ยกเลิก', 'เรียบร้อย', 'ไม่เรียบร้อย', 'รอเคลม', 'รอเบิก', 'อื่น'];
const DONE_STATUSES = ['เสร็จ', 'เรียบร้อย'];
function isNameNoDigit_(name, fieldName) { if (/\d/.test(String(name || ''))) throw new Error('ชื่อผู้แจ้งต้องไม่มีตัวเลข'); return name; }

function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function sheet_(name, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  return sh;
}
function headerRow_(sh) {
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const row = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h || '').trim(); });
  while (row.length && !row[row.length - 1]) row.pop();
  return row;
}
function ensureHeaders_(sh, headers) {
  const current = headerRow_(sh);
  if (!current.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    return headers.slice();
  }
  // ชีตยังไม่มีแถวข้อมูล: จัด header row ให้ตรงลำดับ (E=building, F=room, G=floor) ไม่แตะแถวข้อมูล
  if (sh.getLastRow() <= 1) {
    const ordered = headers.slice();
    current.forEach(function(h) { if (h && ordered.indexOf(h) < 0) ordered.push(h); });
    sh.getRange(1, 1, 1, ordered.length).setValues([ordered]);
    sh.getRange(1, ordered.length + 1, 1, Math.max(1, sh.getLastColumn() - ordered.length)).clearContent();
    return ordered;
  }
  headers.forEach(function(h) {
    if (current.indexOf(h) < 0) {
      current.push(h);
      sh.getRange(1, current.length).setValue(h);
    }
  });
  return current;
}
function rows_(sh) {
  const v = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  return v.slice(1).map(function(r, i) {
    const o = { row: i + 2 };
    v[0].forEach(function(h, j) {
      const val = r[j];
      o[h] = val instanceof Date ? val.toISOString() : val;
    });
    return o;
  }).filter(function(r) { return r.request_id; });
}
function currentUserEmail_() {
  const email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email || !email.endsWith('@shc.ac.th')) throw new Error('อนุญาตเฉพาะบัญชี @shc.ac.th');
  // ผู้ใช้ที่ชื่อมีตัวเลขเข้าใช้ไม่ได้ (Apps Script รู้ได้เฉพาะอีเมล; ใช้ชื่อที่มาจากอีเมล)
  const localName = email.split('@')[0];
  if (/\d/.test(localName)) throw new Error('ไม่อนุญาตให้เข้าใช้งานบัญชีที่ชื่อมีตัวเลข');
  return email;
}
function isAdmin_(email) { return ADMINS.indexOf(email) >= 0; }
function clean_(v, max) {
  let s = String(v == null ? '' : v).trim();
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (s.length > (max || 500)) throw new Error('ข้อมูลยาวเกินกำหนด');
  return s;
}
function required_(v, name, max) {
  const s = clean_(v, max);
  if (!s) throw new Error('กรุณากรอก ' + name);
  return s;
}

function doGet(e) {
  const page = String((e && e.parameter && e.parameter.page) || '').toLowerCase();
  if (page === 'admin') {
    try {
      const email = currentUserEmail_();
      if (!isAdmin_(email)) return HtmlService.createHtmlOutput('<div style="font-family:sans-serif;padding:24px;">เฉพาะผู้ดูแลระบบเท่านั้น</div>');
    } catch (err) {
      // ยังไม่ได้ล็อกอิน: แสดงหน้าเข้าสู่ระบบฝั่งเว็บแล้วให้ตรวจใหม่
    }
  }
  if (['', 'index', 'user', 'admin'].indexOf(page) < 0) {
    return HtmlService.createHtmlOutput('<div style="font-family:sans-serif;padding:24px;">ไม่พบหน้าที่ต้องการ</div>');
  }
  const t = HtmlService.createTemplateFromFile('Index');
  t.page = page;
  return t.evaluate().setTitle('งานซ่อมบำรุงอาคารสถานที่').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function include(filename) { return HtmlService.createHtmlOutputFromFile(filename).getContent(); }

function getCurrentUser() {
  const email = currentUserEmail_();
  return { success: true, email: email, name: email.split('@')[0], isAdmin: isAdmin_(email), workTypes: WORK_TYPES };
}
function listRequests() {
  const email = currentUserEmail_();
  const sh = ss_().getSheetByName(REQUEST_SHEET);
  if (!sh || sh.getLastRow() < 2) return { success: true, data: [] };
  const rows = rows_(sh).filter(function(r) { return isAdmin_(email) ? true : String(r.requester_email || '').toLowerCase() === email; });
  rows.sort(function(a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  return { success: true, data: rows };
}
function addRequest(p) {
  const email = currentUserEmail_();
  const category = clean_(p.category, 40);
  const subs = WORK_TYPES[category];
  if (!subs) throw new Error('หมวดไม่ถูกต้อง');
  const item = clean_(p.item, 80);
  if (subs.indexOf(item) < 0) throw new Error('ประเภทไม่ถูกต้อง');
  const urgency = clean_(p.urgency || 'ปกติ', 20);
  if (URGENCIES.indexOf(urgency) < 0) throw new Error('ความเร่งด่วนไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_(REQUEST_SHEET, REQUEST_HEADERS);
    const headers = ensureHeaders_(sh, REQUEST_HEADERS);
    const id = 'FAC-' + new Date().getTime();
    const now = new Date();
    const record = {
      request_id: id,
      created_at: now,
      requester_email: email,
      requester_name: isNameNoDigit_(required_(p.requester_name, 'ชื่อผู้แจ้ง', 120), 'ชื่อผู้แจ้ง'),
      building: required_(p.building, 'อาคาร', 120),
      floor: clean_(p.floor || '-', 60),
      room: required_(p.room || p.location, 'สถานที่/ห้อง', 120),
      category: category,
      item: item,
      detail: required_(p.detail, 'รายละเอียด', 1000),
      urgency: urgency,
      photo_url: clean_(p.photo_url, 500),
      status: 'รับเรื่อง',
      assignee: '',
      note: '',
      updated_at: now,
      version: 1,
      phone: required_(p.phone, 'เบอร์โทรศัพท์', 30)
    };
    sh.appendRow(headers.map(function(h) { return record[h] == null ? '' : record[h]; }));
    return { success: true, request_id: id };
  } finally { lock.releaseLock(); }
}
function updateRequest(p) {
  const email = currentUserEmail_();
  if (!isAdmin_(email)) throw new Error('เฉพาะ admin');
  const status = clean_(p.status, 40);
  if (STATUSES.indexOf(status) < 0) throw new Error('สถานะไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_(REQUEST_SHEET, REQUEST_HEADERS);
    const headers = headerRow_(sh);
    const row = Number(p.row);
    if (!Number.isInteger(row) || row < 2 || row > sh.getLastRow()) throw new Error('row ไม่ถูกต้อง');
    const values = sh.getRange(row, 1, 1, headers.length).getValues()[0];
    const current = {};
    headers.forEach(function(h, i) { current[h] = values[i]; });
    if (String(p.expectedVersion || '') !== String(current.version || '')) throw new Error('ข้อมูลเปลี่ยนแล้ว');
    const fromStatus = current.status;
    function set_(name, val) { const i = headers.indexOf(name); if (i >= 0) values[i] = val; }
    set_('status', status);
    if (p.assignee !== undefined) set_('assignee', clean_(p.assignee, 120));
    if (p.note !== undefined) set_('note', clean_(p.note, 1000));
    set_('updated_at', new Date());
    set_('version', Number(current.version || 0) + 1);
    sh.getRange(row, 1, 1, headers.length).setValues([values]);
    const audit = sheet_(AUDIT_SHEET, AUDIT_HEADERS);
    audit.appendRow(['AUD-' + new Date().getTime(), current.request_id, email, 'update', fromStatus, status, clean_(p.note, 1000), new Date()]);
    return { success: true };
  } finally { lock.releaseLock(); }
}
function deleteRequest(p) {
  const email = currentUserEmail_();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = ss_().getSheetByName(REQUEST_SHEET);
    if (!sh) throw new Error('ไม่พบรายการ');
    const headers = headerRow_(sh);
    const row = Number(p.row);
    if (!Number.isInteger(row) || row < 2 || row > sh.getLastRow()) throw new Error('row ไม่ถูกต้อง');
    const values = sh.getRange(row, 1, 1, headers.length).getValues()[0];
    const current = {};
    headers.forEach(function(h, i) { current[h] = values[i]; });
    if (!isAdmin_(email) && String(current.requester_email || '').toLowerCase() !== email) throw new Error('ลบได้เฉพาะรายการของตนเอง หรือ admin');
    if (String(p.expectedVersion || '') !== String(current.version || '')) throw new Error('ข้อมูลเปลี่ยนแล้ว');
    sh.deleteRow(row);
    return { success: true };
  } finally { lock.releaseLock(); }
}
function getAudit(requestId) {
  const email = currentUserEmail_();
  if (!isAdmin_(email)) throw new Error('เฉพาะ admin');
  const sh = ss_().getSheetByName(AUDIT_SHEET);
  if (!sh || sh.getLastRow() < 2) return { success: true, data: [] };
  const id = clean_(requestId, 80);
  const v = sh.getDataRange().getValues();
  if (v.length < 2) return { success: true, data: [] };
  return { success: true, data: v.slice(1).map(function(r) {
    const o = {};
    v[0].forEach(function(h, j) { const val = r[j]; o[h] = val instanceof Date ? val.toISOString() : val; });
    return o;
  }).filter(function(r) { return !id || r.request_id === id; }) };
}
