/**
 * OT Rate Engine (pure function) — F-10
 * port 1:1 จาก src/ot-engine.js เดิม (ห้ามปรับ logic)
 */
import { Injectable } from '@nestjs/common';

const STEP = 15; // นาที — ตรงข้อจำกัดการกรอกของ F-03

export type DayType = 'work' | 'weekly' | 'special';

export interface OtSegment {
  startMin: number;
  endMin: number;
  hours: number;
  rate: number;
  weightedHours: number;
}

function rateAt(dayType: DayType, tMin: number, elapsedHours: number): number {
  const clock = tMin % 1440;
  if (dayType === 'special') return 3;
  if (dayType === 'weekly') return 2;
  if (clock >= 22 * 60) return 2;
  return elapsedHours < 2 ? 1.5 : 2;
}

@Injectable()
export class OtEngineService {
  computeOt(startMin: number, endMinRaw: number, dayType: DayType = 'work') {
    let endMin = endMinRaw;
    const overnight = endMin <= startMin;
    if (overnight) endMin += 1440;

    const segments: OtSegment[] = [];
    let t = startMin;
    while (t < endMin) {
      const segStart = t;
      const rate = rateAt(dayType, t, (t - startMin) / 60);
      t += STEP;
      while (t < endMin && rateAt(dayType, t, (t - startMin) / 60) === rate) t += STEP;
      const segEnd = Math.min(t, endMin);
      const hours = (segEnd - segStart) / 60;
      segments.push({ startMin: segStart, endMin: segEnd, hours, rate, weightedHours: hours * rate });
    }

    return {
      segments,
      totalHours: segments.reduce((s, x) => s + x.hours, 0),
      totalWeightedHours: segments.reduce((s, x) => s + x.weightedHours, 0),
      overnight,
    };
  }

  fmtMin(min: number) {
    const m = ((min % 1440) + 1440) % 1440;
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(Math.floor(m / 60))}:${p(m % 60)}`;
  }
}
