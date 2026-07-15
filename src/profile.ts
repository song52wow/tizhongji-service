import { getDb } from './db';
import type { UserProfile, UpdateProfileInput, ErrorResponse } from './types';

const MIN_HEIGHT = 50.0; // cm
const MAX_HEIGHT = 250.0; // cm

/**
 * 获取用户资料。无记录时返回 { height: null }。
 */
export function getProfile(userId: string): UserProfile | ErrorResponse {
  if (!userId || typeof userId !== 'string' || userId.trim() === '') {
    return { success: false, error: 'userId 为必填项', statusCode: 400 };
  }
  const db = getDb();
  const row = db
    .prepare('SELECT height FROM user_profiles WHERE user_id = ?')
    .get(userId.trim()) as { height: number | null } | undefined;
  return { height: row?.height ?? null };
}

/**
 * upsert 用户资料。height 可为 null（清除设置）。
 */
export function upsertProfile(
  userId: string,
  input: UpdateProfileInput
): UserProfile | ErrorResponse {
  if (!userId || typeof userId !== 'string' || userId.trim() === '') {
    return { success: false, error: 'userId 为必填项', statusCode: 400 };
  }

  let height: number | null = null;
  if (input.height !== undefined && input.height !== null) {
    if (typeof input.height !== 'number' || !Number.isFinite(input.height)) {
      return { success: false, error: '身高值无效', statusCode: 400 };
    }
    if (input.height < MIN_HEIGHT || input.height > MAX_HEIGHT) {
      return { success: false, error: `身高需在 ${MIN_HEIGHT}~${MAX_HEIGHT} cm 范围内`, statusCode: 400 };
    }
    height = Math.round(input.height * 10) / 10;
  }

  const db = getDb();
  const now = new Date().toISOString();
  const uid = userId.trim();

  const existing = db
    .prepare('SELECT user_id FROM user_profiles WHERE user_id = ?')
    .get(uid) as { user_id: string } | undefined;

  if (existing) {
    db.prepare('UPDATE user_profiles SET height = ?, updated_at = ? WHERE user_id = ?').run(
      height,
      now,
      uid
    );
  } else {
    db.prepare(
      'INSERT INTO user_profiles (user_id, height, created_at, updated_at) VALUES (?, ?, ?, ?)'
    ).run(uid, height, now, now);
  }

  return { height };
}
