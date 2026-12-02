# ระบบแจ้งซ่อมอาคารสถานที่ (MVP)

## Architecture
- Frontend and backend are served by the same Apps Script Web App using HtmlService
- UI files: Index.html, User.html, Admin.html, Styles.html
- Backend: Code.gs
- ใช้ `google.script.run` ไม่มี fetch/CORS/GIS/tokeninfo
- ยืนยันผู้ใช้ด้วย `Session.getActiveUser().getEmail()`
- Admin exact: `whatman@shc.ac.th`
- Sheet เดิม: 1P2ygVUuji7xnfk3O9D9xCjv_IQa6dqIyCJBQBIw8GQY (ห้ามสร้าง/ล้าง/แชร์ใหม่)

## Schema
- `Requests`
- `Audit`

## Deploy
1. สร้าง/ใช้ Apps Script project
2. วางไฟล์ทั้งหมด
3. ตั้ง `SPREADSHEET_ID`
4. Deploy Web App:
   - Execute as: Me
   - Access: จำกัดโดเมน @shc.ac.th
5. ทดสอบว่า `Session.getActiveUser().getEmail()` ไม่ว่าง

## Tests (ยังไม่ live)
- static review only
- no deploy
- no sheet writes
- no sharing changes

## Blockers
- owner ต้อง authorize/deploy Apps Script
- ต้องทดสอบ live Session email และ UI flows
- หาก Session email ว่าง ให้รายงาน blocker แทน fallback เป็น Anyone/query-token
