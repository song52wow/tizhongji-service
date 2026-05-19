import { addDaysToDateString, formatDateInAppTimezone, getTodayInAppTimezone } from '../src/date-utils';

describe('date-utils (Asia/Shanghai)', () => {
  test('formatDateInAppTimezone uses China calendar when process TZ is UTC', () => {
    const prevTz = process.env.TZ;
    process.env.TZ = 'UTC';
    try {
      // 2026-05-19 20:00 UTC = 2026-05-20 04:00 CST
      const instant = new Date('2026-05-19T20:00:00.000Z');
      expect(formatDateInAppTimezone(instant)).toBe('2026-05-20');
      expect(getTodayInAppTimezone()).toBe(formatDateInAppTimezone(new Date()));
    } finally {
      if (prevTz === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = prevTz;
      }
    }
  });

  test('addDaysToDateString shifts calendar days', () => {
    expect(addDaysToDateString('2026-05-20', -1)).toBe('2026-05-19');
    expect(addDaysToDateString('2026-05-01', -1)).toBe('2026-04-30');
  });
});
