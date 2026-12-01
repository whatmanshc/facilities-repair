# ระบบแจ้งซ่อมอาคารสถานที่ (MVP)

## Architecture
- Frontend: GitHub Pages static files
- Backend: Apps Script Web App serving `Bridge.html`
- Bridge ใช้ `google.script.run` และสื่อสารกับ parent ผ่าน `postMessage` โดยตรวจ `event.origin`
- ไม่มี GIS token, tokeninfo, idToken, localStorage credential, หรือ fetch ข้าม origin
- ยืนยันผู้ใช้ด้วย `Session.getActiveUser().getEmail()`
- Admin exact: `whatman@shc.ac.th`
- Sheet เดิม: 1P2ygVUuji7xnfk3O9D9xCjv_IQa6dqIyCJBQBIw8GQY (ห้ามสร้าง/ล้าง/แชร์ใหม่)

## Schema
- `Requests`
- `Audit`

## Deploy
1. สร้าง/ใช้ Apps Script project
2. วาง `Code.gs`, `Bridge.html`
3. ตั้ง `SPREADSHEET_ID`
4. Deploy Web App:
   - Execute as: Me
   - Access: ตามการจำกัดโดเมน/ผู้ใช้
5. ใส่ Web App URL ใน `index.html`, `user.html`, `admin.html` ที่ `iframe#bridge src`
6. ทดสอบว่า `Session.getActiveUser().getEmail()` ไม่ว่าง

## Tests (ยังไม่ live)
- static review only
- no deploy
- no sheet writes
- no sharing changes

## Blockers
- owner ต้อง authorize/deploy Apps Script
- ต้องทดสอบ live Session email และ iframe/postMessage flow
- หาก Session email ว่าง ให้รายงาน blocker แทน fallback เป็น Anyone/query-token