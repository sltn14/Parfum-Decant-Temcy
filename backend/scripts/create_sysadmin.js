// Buat akun Administrator Sistem pertama di server baru (database awal tidak berisi pengguna).
//   SYSADMIN_EMAIL=... SYSADMIN_PASSWORD=... node scripts/create_sysadmin.js
// Berhenti bila sudah ada sysadmin atau email sudah terdaftar. Kata sandi tidak pernah dicetak.
require('dotenv').config();

const email = String(process.env.SYSADMIN_EMAIL || '').trim();
const password = String(process.env.SYSADMIN_PASSWORD || '');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.error('Dibatalkan: SYSADMIN_EMAIL tidak valid.'); process.exit(1); }
if (password.length < 12) { console.error('Dibatalkan: SYSADMIN_PASSWORD minimal 12 karakter.'); process.exit(1); }

const bcrypt = require('bcryptjs');
const sequelize = require('../src/config/database');
const User = require('../src/modules/auth/user.model');

(async () => {
  try {
    await sequelize.authenticate();
    if (await User.findOne({ where: { role: 'sysadmin' } })) throw new Error('sudah ada akun sysadmin. Tambah akun lain lewat halaman Sysadmin.');
    if (await User.findOne({ where: { email } })) throw new Error('email sudah terdaftar.');
    await User.create({
      full_name: 'Administrator Sistem', email, password: await bcrypt.hash(password, 10),
      role: 'sysadmin', is_verified: true, is_active: true
    });
    console.log(`Akun sysadmin dibuat: ${email}`);
  } catch (e) {
    console.error('Gagal:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
