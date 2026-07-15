import { resetDb, getDb, closeDb } from '../src/db';
import { upsertWeightRecord, listWeightRecords } from '../src/weight-record';

beforeEach(() => {
  resetDb();
  getDb(true);
});

afterAll(() => {
  closeDb();
});

describe('weight-record bodyFat', () => {
  const base = { userId: 'user1', date: '2026-05-01', period: 'morning' as const, weight: 70 };

  it('stores bodyFat when provided', () => {
    const result = upsertWeightRecord({ ...base, bodyFat: 22.5 }) as any;
    expect(result.bodyFat).toBe(22.5);
  });

  it('leaves bodyFat undefined when omitted', () => {
    const result = upsertWeightRecord(base) as any;
    expect(result.bodyFat).toBeUndefined();
  });

  it('returns bodyFat in list results', () => {
    upsertWeightRecord({ ...base, bodyFat: 18 });
    const result = listWeightRecords({ userId: 'user1' }) as any;
    expect(result.items[0].bodyFat).toBe(18);
  });

  it('updates bodyFat on upsert of same date/period', () => {
    upsertWeightRecord({ ...base, bodyFat: 20 });
    const result = upsertWeightRecord({ ...base, bodyFat: 25 }) as any;
    expect(result.bodyFat).toBe(25);
  });

  it('clears bodyFat when omitted on update', () => {
    upsertWeightRecord({ ...base, bodyFat: 20 });
    const result = upsertWeightRecord(base) as any;
    expect(result.bodyFat).toBeUndefined();
  });

  it('rejects bodyFat out of range (too high)', () => {
    const result = upsertWeightRecord({ ...base, bodyFat: 80 }) as any;
    expect(result.success).toBe(false);
    expect(result.statusCode).toBe(400);
  });

  it('rejects bodyFat <= 0', () => {
    const result = upsertWeightRecord({ ...base, bodyFat: 0 }) as any;
    expect(result.success).toBe(false);
  });

  it('rejects non-finite bodyFat', () => {
    const result = upsertWeightRecord({ ...base, bodyFat: Infinity }) as any;
    expect(result.success).toBe(false);
  });
});
