const SPREADSHEET_ID = '1P2ygVUuji7xnfk3O9D9xCjv_IQa6dqIyCJBQBIw8GQY';
const REQUEST_SHEET = 'Requests';
const AUDIT_SHEET = 'Audit';
const CLIENT_ID = '1083917668843-6mbdkj7h7qs38h1mur3vbh3fbde2jh0t.apps.googleusercontent.com';
const ADMIN_EMAIL = 'whatman@shc.ac.th';
const REQUEST_HEADERS = ['request_id','created_at','requester_email','requester_name','building','floor','room','category','item','detail','urgency','photo_url','status','assignee','note','updated_at','version'];
const AUDIT_HEADERS = ['audit_id','request_id','actor_email','action','from_status','to_status','note','created_at'];
const CATEGORIES = ['ไฟฟ้า','ประปา','แอร์','อาคาร','ทำความสะอาด'];
const URGENCIES = ['ปกติ','ด่วน','ด่วนมาก'];
const STATUSES = ['รับเรื่อง','ตรวจสอบ','กำลังซ่อม','รออะไหล่/ข้อมูล','เสร็จ','ยกเลิก'];

function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function sheet_(name, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  return sh;
}
function rows_(sh) {
  const v = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  return v.slice(1).map((r, i) => {
    const o = { row: i + 2 };
    v[0].forEach((h, j) => { const val = r[j]; o[h] = val instanceof Date ? val.toISOString() : val; });
    return o;
  }).filter(r => r.request_id);
}
function verifyToken_(token) {
  if (!token) throw new Error('กรุณาเข้าสู่ระบบใหม่');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', {
    method: 'post',
    contentType: 'application/x-www-form-urlencoded',
    payload: 'id_token=' + encodeURIComponent(token),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('token ไม่ถูกต้อง');
  const c = JSON.parse(res.getContentText());
  const email = String(c.email || '').toLowerCase();
  if (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') throw new Error('issuer ไม่ถูกต้อง');
  if (c.aud !== CLIENT_ID) throw new Error('audience ไม่ถูกต้อง');
  if (String(c.email_verified) !== 'true') throw new Error('email ยังไม่ยืนยัน');
  if (c.hd !== 'shc.ac.th') throw new Error('เฉพาะโดเมน shc.ac.th');
  if (!email.endsWith('@shc.ac.th')) throw new Error('เฉพาะบัญชี @shc.ac.th');
  const now = Math.floor(Date.now() / 1000);
  if (c.exp && Number(c.exp) < now) throw new Error('token หมดอายุ');
  return email;
}
function isAdmin_(email) { return email === ADMIN_EMAIL; }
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
function json_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }

function getCurrentUser(payload) {
  const email = verifyToken_(payload && payload.idToken);
  return { success: true, email: email, name: email.split('@')[0], isAdmin: isAdmin_(email) };
}
function listRequests(payload) {
  const email = verifyToken_(payload && payload.idToken);
  const sh = sheet_('Requests', REQUEST_HEADERS);
  const rows = rows_(sh).filter(r => isAdmin_(email) ? true : r.requester_email === email);
  return { success: true, data: rows };
}
function addRequest(payload) {
  const email = verifyToken_(payload && payload.idToken);
  const category = clean_(payload.category, 40);
  if (CATEGORIES.indexOf(category) < 0) throw new Error('หมวดไม่ถูกต้อง');
  const urgency = clean_(payload.urgency, 20);
  if (URGENCIES.indexOf(urgency) < 0) throw new Error('ความเร่งด่วนไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_('Requests', REQUEST_HEADERS);
    const id = 'FAC-' + new Date().getTime();
    sh.appendRow([id, new Date(), email, clean_(payload.requester_name, 120) || email, required_(payload.building, 'อาคาร', 80), required_(payload.floor, 'ชั้น', 20), required_(payload.room, 'ห้อง', 40), category, required_(payload.item, 'อุปกรณ์/จุดที่เสีย', 120), required_(payload.detail, 'รายละเอียด', 1000), urgency, clean_(payload.photo_url, 500), 'รับเรื่อง', '', '', new Date(), 1]);
    return { success: true, request_id: id };
  } finally { lock.releaseLock(); }
}
function updateRequest(payload) {
  const email = verifyToken_(payload && payload.idToken);
  if (!isAdmin_(email)) throw new Error('เฉพาะ admin');
  const status = clean_(payload.status, 40);
  if (STATUSES.indexOf(status) < 0) throw new Error('สถานะไม่ถูกต้อง');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = sheet_('Requests', REQUEST_HEADERS);
    const row = Number(payload.row);
    if (!Number.isInteger(row) || row < 2 || row > sh.getLastRow()) throw new Error('row ไม่ถูกต้อง');
    const values = sh.getRange(row, 1, 1, REQUEST_HEADERS.length).getValues()[0];
    const current = {};
    REQUEST_HEADERS.forEach((h, i) => current[h] = values[i]);
    if (String(payload.expectedVersion || '') !== String(current.version || '')) throw new Error('ข้อมูลเปลี่ยนแล้ว');
    const fromStatus = current.status;
    values[REQUEST_HEADERS.indexOf('status')] = status;
    values[REQUEST_HEADERS.indexOf('assignee')] = clean_(payload.assignee, 120);
    values[REQUEST_HEADERS.indexOf('note')] = clean_(payload.note, 1000);
    values[REQUEST_HEADERS.indexOf('updated_at')] = new Date();
    values[REQUEST_HEADERS.indexOf('version')] = Number(current.version || 0) + 1;
    sh.getRange(row, 1, 1, REQUEST_HEADERS.length).setValues([values]);
    const audit = sheet_('Audit', AUDIT_HEADERS);
    audit.appendRow(['AUD-' + new Date().getTime(), current.request_id, email, 'update', fromStatus, status, clean_(payload.note, 1000), new Date()]);
    return { success: true };
  } finally { lock.releaseLock(); }
}
function getAudit(payload) {
  const email = verifyToken_(payload && payload.idToken);
  if (!isAdmin_(email)) throw new Error('เฉพาะ admin');
  const sh = sheet_('Audit', AUDIT_HEADERS);
  const id = clean_(payload.request_id, 80);
  const v = sh.getDataRange().getValues();
  if (v.length < 2) return { success: true, data: [] };
  return { success: true, data: v.slice(1).map(r => {
    const o = {}; v[0].forEach((h, j) => { const val = r[j]; o[h] = val instanceof Date ? val.toISOString() : val; });
    return o;
  }).filter(r => r.request_id === id) };
}

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('Bridge').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.action === 'list') return json_(listRequests(body));
    if (body.action === 'add') return json_(addRequest(body));
    if (body.action === 'update') return json_(updateRequest(body));
    if (body.action === 'audit') return json_(getAudit(body));
    if (body.action === 'currentUser') return json_(getCurrentUser(body));
    throw new Error('unknown action');
  } catch (err) { return json_({ success: false, error: err.message }); }
}