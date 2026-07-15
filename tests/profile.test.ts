import { resetDb, getDb, closeDb } from '../src/db';
import { getProfile, upsertProfile } from '../src/profile';

beforeEach(() => {
  resetDb();
  getDb(true);
});

afterAll(() => {
  closeDb();
});

describe('getProfile', () => {
  it('returns height null when no profile exists', () => {
    const result = getProfile('user1') as any;
    expect(result.height).toBeNull();
  });

  it('rejects empty userId', () => {
    const result = getProfile('') as any;
    expect(result.success).toBe(false);
    expect(result.statusCode).toBe(400);
  });
});

describe('upsertProfile', () => {
  it('creates a profile with height', () => {
    const result = upsertProfile('user1', { height: 175 }) as any;
    expect(result.height).toBe(175);
    expect(getProfile('user1')).toEqual({ height: 175 });
  });

  it('updates an existing profile', () => {
    upsertProfile('user1', { height: 170 });
    const result = upsertProfile('user1', { height: 180 }) as any;
    expect(result.height).toBe(180);
    expect(getProfile('user1')).toEqual({ height: 180 });
  });

  it('rounds height to one decimal', () => {
    const result = upsertProfile('user1', { height: 175.26 }) as any;
    expect(result.height).toBe(175.3);
  });

  it('allows clearing height with null', () => {
    upsertProfile('user1', { height: 175 });
    const result = upsertProfile('user1', { height: null }) as any;
    expect(result.height).toBeNull();
  });

  it('rejects height below range', () => {
    const result = upsertProfile('user1', { height: 40 }) as any;
    expect(result.success).toBe(false);
    expect(result.statusCode).toBe(400);
  });

  it('rejects height above range', () => {
    const result = upsertProfile('user1', { height: 260 }) as any;
    expect(result.success).toBe(false);
  });

  it('rejects non-finite height', () => {
    const result = upsertProfile('user1', { height: NaN }) as any;
    expect(result.success).toBe(false);
  });

  it('rejects empty userId', () => {
    const result = upsertProfile('', { height: 175 }) as any;
    expect(result.success).toBe(false);
  });

  it('isolates profiles per user', () => {
    upsertProfile('user1', { height: 175 });
    upsertProfile('user2', { height: 160 });
    expect(getProfile('user1')).toEqual({ height: 175 });
    expect(getProfile('user2')).toEqual({ height: 160 });
  });
});
