// Login Google di website. Token JWT tidak pernah lewat URL: setelah Google mengembalikan pengguna,
// frontend hanya menerima kode sekali pakai (60 detik) lalu menukarnya lewat POST.
// `state` dan kode diikat ke cookie browser yang memulai login, jadi tautan callback milik orang lain ditolak.
const crypto = require('crypto');

const COOKIE = 'g_login';
const CODE_TTL_MS = 60 * 1000;
const STATE_TTL_MS = 10 * 60 * 1000;
const codes = new Map(); // kode -> { userId, state, expiresAt }; cukup untuk satu proses server

const cookieOptions = () => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/google'
});
const same = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};

const startLogin = (res) => {
  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(COOKIE, state, { ...cookieOptions(), maxAge: STATE_TTL_MS });
  return state;
};
const stateValid = (req) => same(req.cookies?.[COOKIE], req.query.state);

const issueCode = (userId, state, now = Date.now()) => {
  for (const [k, v] of codes) if (v.expiresAt <= now) codes.delete(k);
  const code = crypto.randomBytes(32).toString('hex');
  codes.set(code, { userId, state, expiresAt: now + CODE_TTL_MS });
  return code;
};

// Mengembalikan user_id, atau null bila kode salah, kedaluwarsa, sudah dipakai, atau dari browser lain
const redeemCode = (code, state, now = Date.now()) => {
  const entry = codes.get(String(code || ''));
  if (!entry) return null;
  codes.delete(String(code));
  return entry.expiresAt > now && same(entry.state, state) ? entry.userId : null;
};

const clearLogin = (res) => res.clearCookie(COOKIE, cookieOptions());

module.exports = { COOKIE, startLogin, stateValid, issueCode, redeemCode, clearLogin };
