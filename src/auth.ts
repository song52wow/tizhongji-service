import http from 'http';
import crypto from 'crypto';

const AUTH_SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';
function getTokenTtlSec(): number {
  return parseInt(process.env.TOKEN_TTL_SEC || '604800', 10);
}
function getWeChatConfig(): { appId: string; appSecret: string } {
  return {
    appId: (process.env.WECHAT_APP_ID || '').trim(),
    appSecret: (process.env.WECHAT_APP_SECRET || '').trim(),
  };
}

export function isWeChatLoginConfigured(): boolean {
  const { appId, appSecret } = getWeChatConfig();
  return Boolean(appId && appSecret);
}

const USER_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

function base64urlEncode(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(str: string): Buffer {
  let s = str.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64');
}

export function createAccessToken(userId: string): string {
  const header = base64urlEncode(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64urlEncode(
    Buffer.from(JSON.stringify({ sub: userId, iat: now, exp: now + getTokenTtlSec() }))
  );
  const sig = base64urlEncode(
    crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${payload}`).digest()
  );
  return `${header}.${payload}.${sig}`;
}

export function verifyAccessToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = base64urlEncode(
    crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${payload}`).digest()
  );
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  } catch {
    return null;
  }
  try {
    const data = JSON.parse(base64urlDecode(payload).toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (typeof data.sub !== 'string' || !USER_ID_RE.test(data.sub)) return null;
    const now = Math.floor(Date.now() / 1000);
    if (typeof data.exp !== 'number' || data.exp < now) return null;
    return data.sub;
  } catch {
    return null;
  }
}

function getUserIdFromHmac(req: http.IncomingMessage): string | null {
  const userId = req.headers['x-user-id'];
  const signature = req.headers['x-user-signature'];
  if (typeof userId !== 'string' || typeof signature !== 'string') return null;
  if (!USER_ID_RE.test(userId)) return null;
  try {
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(userId).digest('hex');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    return crypto.timingSafeEqual(sigBuf, expBuf) ? userId : null;
  } catch {
    return null;
  }
}

export function getAuthenticatedUserId(req: http.IncomingMessage): string | null {
  const auth = req.headers['authorization'];
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    if (!token) return null;
    return verifyAccessToken(token);
  }
  return getUserIdFromHmac(req);
}

export function sanitizeWeChatUserId(openid: string): string | null {
  const userId = `wx_${openid}`;
  return USER_ID_RE.test(userId) ? userId : null;
}

interface WeChatSessionResult {
  openid: string;
  session_key?: string;
}

interface WeChatSessionError {
  errcode: number;
  errmsg?: string;
}

export async function wechatCode2Session(
  code: string
): Promise<{ ok: true; session: WeChatSessionResult } | { ok: false; error: string; statusCode: number }> {
  const { appId, appSecret } = getWeChatConfig();
  if (!appId || !appSecret) {
    return { ok: false, error: '微信登录未配置', statusCode: 503 };
  }
  const url =
    'https://api.weixin.qq.com/sns/jscode2session' +
    `?appid=${encodeURIComponent(appId)}` +
    `&secret=${encodeURIComponent(appSecret)}` +
    `&js_code=${encodeURIComponent(code)}` +
    '&grant_type=authorization_code';

  let data: WeChatSessionResult & WeChatSessionError;
  try {
    const res = await fetch(url);
    data = (await res.json()) as WeChatSessionResult & WeChatSessionError;
  } catch {
    return { ok: false, error: '微信服务暂不可用', statusCode: 502 };
  }

  if (data.errcode) {
    return { ok: false, error: data.errmsg || '微信登录失败', statusCode: 401 };
  }
  if (!data.openid) {
    return { ok: false, error: '微信登录失败', statusCode: 401 };
  }
  return { ok: true, session: { openid: data.openid, session_key: data.session_key } };
}
