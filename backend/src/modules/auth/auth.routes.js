const express = require('express');
const router = express.Router();
const { authenticate } = require('../../middleware/auth.middleware');
const { register, login, logout, getMe, forgotPassword, resetPassword } = require('./auth.controller');
const passport = require('../../config/passport');
const { isGoogleReady } = require('../../config/passport');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('../../middleware/rateLimit.middleware');
const { googleMobile } = require('./googleMobile.controller');
const { clientUrl } = require('../../config/clientUrl');
const googleWeb = require('./googleWeb');
const User = require('./user.model');

// Batasi percobaan berulang pada endpoint sensitif
// AUTH_RATE_LIMIT_MAX: naikkan sementara bila banyak pengguna memakai satu IP (mis. sesi SUS di satu WiFi)
const authMax = parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20;
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: authMax, message: 'Terlalu banyak percobaan, coba lagi nanti' });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: 'Terlalu banyak permintaan reset password, coba lagi nanti' });

router.post('/forgot-password', resetLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
// Login Google dari aplikasi mobile (body: { idToken }), balasan { token, user } seperti /login
router.post('/google/mobile', authLimiter, googleMobile);
router.get('/me', authenticate, getMe);

// Google OAuth routes
const loginError = (res, reason) => res.redirect(`${clientUrl()}/login?error=${reason}`);

router.get('/google', (req, res, next) => {
  if (!isGoogleReady()) return loginError(res, 'google_unavailable');
  return passport.authenticate('google', { scope: ['profile', 'email'], state: googleWeb.startLogin(res) })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  if (!isGoogleReady()) return loginError(res, 'google_unavailable');
  if (!googleWeb.stateValid(req)) return loginError(res, 'google');

  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err || !user) {
      return loginError(res, info?.message === 'inactive' ? 'google_inactive' : 'google');
    }

    // Hanya kode sekali pakai yang lewat URL, bukan token
    const code = googleWeb.issueCode(user.user_id, req.query.state);
    res.redirect(`${clientUrl()}/auth/google/callback?code=${code}`);
  })(req, res, next);
});

// Tukar kode sekali pakai menjadi token (body: { code })
router.post('/google/exchange', authLimiter, async (req, res) => {
  try {
    const userId = googleWeb.redeemCode(req.body?.code, req.cookies?.[googleWeb.COOKIE]);
    googleWeb.clearLogin(res);
    if (!userId) return res.status(401).json({ message: 'Sesi login Google tidak berlaku, silakan ulangi' });

    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password', 'google_id', 'reset_token', 'reset_token_expires'] }
    });
    if (!user || !user.is_active) return res.status(401).json({ message: 'Akun tidak ditemukan atau dinonaktifkan' });

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ token, user });
  } catch (err) {
    console.error('Google exchange error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
