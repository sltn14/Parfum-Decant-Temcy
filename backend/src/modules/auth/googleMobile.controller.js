const jwt = require('jsonwebtoken');
const User = require('./user.model');

// Login Google untuk aplikasi mobile: aplikasi mengirim ID token Google, server memverifikasinya
// lalu menerbitkan JWT Website yang sama seperti login email/password.
//
// Verifikasi memakai endpoint tokeninfo Google (tanda tangan diperiksa oleh Google), jadi tidak perlu
// dependensi baru. Cocok untuk beban kecil (login saja). Bila trafik naik, ganti dengan
// google-auth-library (OAuth2Client.verifyIdToken) yang memeriksa tanda tangan secara lokal.
//
// Env: GOOGLE_MOBILE_CLIENT_IDS = daftar Client ID (Android, iOS, Web) dipisah koma. Wajib diisi.
const TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

const allowedAudiences = () =>
  (process.env.GOOGLE_MOBILE_CLIENT_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);

const verifyIdToken = async (idToken) => {
  const url = `${TOKENINFO_URL}?id_token=${encodeURIComponent(idToken)}`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) return null;
  const info = await resp.json();

  if (!allowedAudiences().includes(info.aud)) return null;
  if (!ISSUERS.includes(info.iss)) return null;
  if (!info.exp || Number(info.exp) * 1000 <= Date.now()) return null;
  if (String(info.email_verified) !== 'true') return null;
  if (!info.sub || !info.email) return null;
  return info;
};

const googleMobile = async (req, res) => {
  try {
    const idToken = req.body?.idToken;
    if (!idToken || typeof idToken !== 'string' || idToken.length > 4096) {
      return res.status(400).json({ message: 'idToken wajib diisi' });
    }
    if (!allowedAudiences().length) {
      return res.status(503).json({ message: 'Login Google mobile belum dikonfigurasi' });
    }

    let info;
    try {
      info = await verifyIdToken(idToken);
    } catch {
      return res.status(502).json({ message: 'Verifikasi Google gagal, coba lagi' });
    }
    if (!info) return res.status(401).json({ message: 'Token Google tidak valid' });

    // Sama dengan alur web (config/passport.js): cari lewat google_id, lalu email, baru buat akun.
    let user = await User.findOne({ where: { google_id: info.sub } });
    if (!user) {
      user = await User.findOne({ where: { email: info.email } });
      if (user) {
        await user.update({ google_id: info.sub });
      } else {
        user = await User.create({
          full_name: info.name || info.email.split('@')[0],
          email: info.email,
          google_id: info.sub,
          is_verified: true,
          password: null
        });
      }
    }

    if (!user.is_active) {
      return res.status(401).json({ message: 'Akun kamu telah dinonaktifkan. Hubungi admin untuk informasi lebih lanjut.' });
    }

    await user.update({ last_login_at: new Date() });

    const token = jwt.sign(
      { user_id: user.user_id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      message: 'Login berhasil',
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        pref_gender: user.pref_gender,
        pref_aroma: user.pref_aroma,
        pref_longevity: user.pref_longevity
      }
    });
  } catch (err) {
    console.error('googleMobile error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { googleMobile, verifyIdToken };
