/**
 * insert ข้อมูล seed ทั้งชุด (เหมือน insertAll ของ store-pg.js เดิม)
 * q = drizzle db หรือ transaction client — ใช้ร่วมกันโดย DatabaseService และ scripts/seed|reset
 */
import * as s from './schema';
import { buildSeed } from './seed';

export async function insertSeedData(q: any) {
  const d = buildSeed();
  if (d.employees.length) await q.insert(s.employees).values(d.employees);
  if (d.requests.length) await q.insert(s.requests).values(d.requests.map((r) => ({ ...r })));
  if (d.tickets.length) await q.insert(s.tickets).values(d.tickets.map((tk) => ({ ...tk })));
  if (d.config.holidays.length) await q.insert(s.holidays).values(d.config.holidays.map((h) => ({ ...h })));
  if (d.config.allowances.length) await q.insert(s.allowances).values(d.config.allowances.map((a) => ({ ...a })));
  if (d.config.otTiers.length) {
    await q.insert(s.otTiers).values(d.config.otTiers.map((t, i) => ({ ord: i + 1, ...t })));
  }
  await q.insert(s.settings).values({ id: 1, ...d.config.settings });
  if (d.auditLog.length) {
    // canonical: ใหม่สุดอยู่หัว → เก็บ seq กลับด้านเพื่อให้ select order by seq ได้ลำดับเดิม
    const rows = d.auditLog.map((a, i) => ({ seq: d.auditLog.length - i, ...a }));
    await q.insert(s.auditLog).values(rows);
  }
  await q.insert(s.counters).values(Object.entries(d.counters).map(([name, value]) => ({ name, value })));
}
