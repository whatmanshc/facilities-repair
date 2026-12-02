# Building

ระบบแจ้งซ่อมอาคารสถานที่ของโรงเรียน

## ใช้งาน

เปิด [Apps Script Web App](https://script.google.com/a/macros/shc.ac.th/s/AKfycbxj6xnqvsNp1tiM7FU_ItwaTPaoP8f7OU4kg4sxCYuI4RquJ3zHMcGi07GRQTvp-M-bXw/exec) ด้วยบัญชี `@shc.ac.th`.

- หน้าเริ่มต้นและ `?page=user`: ฟอร์มแจ้งซ่อมบำรุง น้ำ / ไฟ / แอร์ / อื่นๆ พร้อมช่องรายละเอียด และรายการของตนเอง
- `?page=admin`: หน้าจัดการสำหรับ `whatman@shc.ac.th` เท่านั้น
- GitHub Pages เป็นแหล่งซอร์ส/สำรองเท่านั้น ไม่ใช่ runtime เพราะหน้าแอปต้องเรียก `google.script.run` จาก HtmlService

## โครงสร้าง

- `Code.gs`: Apps Script backend, ตรวจบัญชีโดเมนฝั่ง server และจำกัด admin
- `Index.html`: หน้า HtmlService แบบ self-contained; route ส่งผ่าน template variable

## ข้อมูลและสิทธิ์

Web App ทำงานในบัญชีเจ้าของและจำกัดการเข้าถึงภายในโดเมนโรงเรียน `@shc.ac.th`. การอ่านรายการและประวัติไม่สร้างชีตหรือเขียนข้อมูล. การส่งคำขอหรือบันทึกการเปลี่ยนสถานะเป็นการเขียนจริงเมื่อผู้ใช้กดส่ง/บันทึกเท่านั้น. ชีตเชื่อมต่อเป็น private และไม่ได้แชร์โดยแอป.

## ตรวจแล้ว

ตรวจหน้าเริ่มต้น, ฟอร์มผู้ใช้ และหน้า admin บน deployment Version 10 ด้วยบัญชี `whatman@shc.ac.th`; เรียกอ่านรายการและ `getAudit` โดยไม่ส่งฟอร์ม. ไม่ได้สร้าง/แก้รายการทดสอบ.
