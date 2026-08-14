# sucoot-svc-request (NestJS)

NestJS (TypeScript) rewrite ของ `sucoot-svc-request` เดิม (Fastify) — **API contract เดิม 100%**
(method, path, request/response shape, status code) เพื่อให้ frontend 2 ตัว (admin + employee app) ใช้ต่อได้โดยไม่แก้

## โครงสร้าง

```
src/
  main.ts                 bootstrap (rawBody: true สำหรับ LINE webhook, CORS origin: true, ValidationPipe คง { error } shape)
  app.module.ts
  common/                 ThaiService (thai.js), OtEngineService (ot-engine.js), serializers (toHrRequest/toMyRequest), types
  database/               Drizzle + Neon Postgres — schema.ts (port จาก db/schema.js), ddl.ts, seed.ts, database.service.ts
  health/                 GET /api/health, /api/server-time
  auth/                   LINE Login OAuth + JWT (HS256, 12 ชม.) + AuthGuard (ใช้เฉพาะ /api/auth/me)
  line/                   POST /api/line/link, /api/line/webhook (เทียบ HMAC ด้วย rawBody) + LineService (pushMessage)
  employees/              GET /api/employees, /api/employees/:id
  attendance/             GET /api/attendance/today, POST /api/attendance/clock (idempotency E-08)
  requests/               CRUD คำขอ + approve/reject/cancel (F-03..F-08)
  tickets/                ทิคเก็ตแจ้งซ่อม/เบิกอุปกรณ์ (F-13)
  notifications/          GET /api/notifications + NotificationsService (fan-out ผ่าน LINE)
  config/                 holidays / ot-tiers / allowance / allowance-defaults / settings (F-09..F-12)
  admin/                  reports / audit-log / dashboard
scripts/
  seed.ts                 npm run seed — สร้างตาราง + seed เฉพาะตอนว่าง
  reset.ts                npm run reset — ล้างทุกตารางแล้ว seed ใหม่
  smoke.ts                npm run smoke — smoke test โดยไม่ต้องมี DB
```

## เริ่มใช้

```powershell
npm install
copy .env.example .env   # ใส่ DATABASE_URL (Neon) และค่า LINE/JWT ตามต้องการ
npm run seed             # ครั้งแรก (หรือปล่อยให้ auto-seed ตอน boot ถ้าตารางว่าง)
npm run dev              # nest start --watch
```

scripts: `dev` / `build` / `start` / `seed` / `reset` / `smoke`

## ความต่างจากเวอร์ชัน Fastify (โดยตั้งใจ)

1. **เขียน DB ตรงผ่าน Drizzle** แทน pattern load-to-memory + persist ทั้งชุด — ผลลัพธ์ข้อมูลเท่ากัน (canonical shape ตัด null key ออกเหมือน `clean()` เดิม)
2. **ตาราง `employees` เพิ่มคอลัมน์ `line_user_id` / `line_display_name`** — schema เดิมไม่มี ทำให้ `/api/line/link` บน Neon หายทุกครั้งที่ persist; เวอร์ชันนี้ persist จริง (ตรงพฤติกรรม JSON store เดิม) มี `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` ใน DDL สำหรับ DB เก่า
3. **ไม่มี JSON file store fallback** — ต้องตั้ง `DATABASE_URL` (ถ้าไม่ตั้ง: app ยัง bootstrap ได้, `/api/health` ตอบ `store: "none"`, route ที่ใช้ DB จะ 500)
4. **`/api/health` ตอบ `store: "neon"` / `"none"`** แทน `"neon"` / `"json"` (ไม่มี JSON store แล้ว)
5. JWT เปลี่ยนจาก `jose` เป็น `@nestjs/jwt` — payload/alg/อายุ เหมือนเดิม (HS256, 12 ชม., sub=employeeId, secret จาก `AUTH_JWT_SECRET`)
6. demo auth เหมือนเดิม: route ส่วนมากรับ `employeeId` ผ่าน query/body ตรง ๆ — มีเพียง `GET /api/auth/me` ที่บังคับ Bearer token
