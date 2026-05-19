process.env.AUTH_SECRET = 'test-jwt-secret';

import {
  createAccessToken,
  verifyAccessToken,
  sanitizeWeChatUserId,
} from '../src/auth';

describe('JWT auth', () => {
  test('createAccessToken and verifyAccessToken round-trip', () => {
    const token = createAccessToken('wx_oABC123');
    expect(verifyAccessToken(token)).toBe('wx_oABC123');
  });

  test('rejects tampered token', () => {
    const token = createAccessToken('user-001');
    const tampered = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
    expect(verifyAccessToken(tampered)).toBeNull();
  });

  test('rejects expired token', () => {
    const prev = process.env.TOKEN_TTL_SEC;
    process.env.TOKEN_TTL_SEC = '-1';
    const token = createAccessToken('user-001');
    process.env.TOKEN_TTL_SEC = prev;
    expect(verifyAccessToken(token)).toBeNull();
  });
});

describe('sanitizeWeChatUserId', () => {
  test('prefixes openid with wx_', () => {
    expect(sanitizeWeChatUserId('o6_bmjrPTlm6_2sgVt7hMZOPfL2M')).toBe(
      'wx_o6_bmjrPTlm6_2sgVt7hMZOPfL2M'
    );
  });
});
