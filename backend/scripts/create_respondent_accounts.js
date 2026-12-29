// Buat akun responden SUS (25 pelanggan + 5 admin) di database DEMO.
// Pelanggan mendapat satu pesanan berstatus delivered (agar tugas ulasan bisa dikerjakan).
//   ALLOW_RESPONDEN_DATA=true node scripts/create_respondent_accounts.js
// Kata sandi acak ditulis ke CSV di LUAR repositori (default %USERPROFILE%\demo_db\resp_kredensial.csv),
// tidak pernah dicetak. Berhenti bila DB_NAME tidak memuat "demo" atau "test".
require('dotenv').config();
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const dbName = String(process.env.DB_NAME || '');
if (process.env.ALLOW_RESPONDEN_DATA !== 'true') { console.error('Dibatalkan: set ALLOW_RESPONDEN_DATA=true.'); process.exit(1); }
if (!/demo|test/i.test(dbName)) { console.error(`Dibatalkan: DB_NAME "${dbName}" tidak memuat "demo" atau "test".`); process.exit(1); }
if (/loadtest/i.test(dbName)) { console.error('Dibatalkan: jangan pakai database uji beban.'); process.exit(1); }

// Di dalam container tidak ada .git dan dua tingkat di atas adalah "/", jadi yang dijaga cukup folder aplikasi
const gitRoot = path.resolve(__dirname, '..', '..');
const repoRoot = fs.existsSync(path.join(gitRoot, '.git')) ? gitRoot : path.resolve(__dirname, '..');
const outCsv = path.resolve(process.env.RESP_CSV || path.join(os.homedir(), 'demo_db', 'resp_kredensial.csv'));
if (outCsv.toLowerCase().startsWith((repoRoot + path.sep).toLowerCase())) { console.error('Dibatalkan: berkas kredensial harus di luar repositori git.'); process.exit(1); }

const bcrypt = require('bcryptjs');
const sequelize = require('../src/config/database');
const User = require('../src/modules/auth/user.model');
const Cart = require('../src/modules/cart/cart.model');
const Product = require('../src/modules/products/product.model');
const Store = require('../src/modules/stores/store.model');
const Order = require('../src/modules/orders/order.model');
const OrderItem = require('../src/modules/orders/order_item.model');

const DOMAIN = 'responden.decanttemcy.test';
const N_CUST = 25, N_ADMIN = 5;
const ALPHA = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pwd = () => Array.from(crypto.randomBytes(10), b => ALPHA[b % ALPHA.length]).join('');
const nn = (i) => String(i).padStart(2, '0');

(async () => {
  try {
    await sequelize.authenticate();
    const store = await Store.findOne({ where: { is_active: true } });
    const prods = await Product.findAll({ where: { is_active: true }, order: [['product_id', 'ASC']], limit: 50 });
    const usable = prods.filter(p => Number(p.price_1ml) > 0).slice(0, 5);
    if (!store || usable.length === 0) throw new Error('Butuh minimal 1 cabang aktif dan 1 produk aktif berharga di database demo.');

    const rows = [['peran', 'email', 'kata_sandi']];
    const list = [];
    for (let i = 1; i <= N_CUST; i++) list.push({ role: 'customer', i, email: `resp_pel${nn(i)}@${DOMAIN}`, name: `Responden Pelanggan ${nn(i)}`, phone: `0813${String(i).padStart(8, '0')}` });
    for (let i = 1; i <= N_ADMIN; i++) list.push({ role: 'admin', i, email: `resp_adm${nn(i)}@${DOMAIN}`, name: `Responden Admin ${nn(i)}`, phone: `0814${String(i).padStart(8, '0')}` });

    let newUsers = 0, newOrders = 0;
    for (const u of list) {
      const plain = pwd();
      const hash = await bcrypt.hash(plain, 10);
      const [row, isNew] = await User.findOrCreate({
        where: { email: u.email },
        defaults: { full_name: u.name, password: hash, role: u.role, phone: u.phone, is_verified: true, is_active: true }
      });
      if (isNew) newUsers++; else await row.update({ password: hash, role: u.role, is_active: true, is_verified: true });
      rows.push([u.role === 'admin' ? 'Admin Toko' : 'Pelanggan', u.email, plain]);

      if (u.role === 'customer') {
        const hasCart = await Cart.findOne({ where: { user_id: row.user_id } });
        if (!hasCart) await Cart.create({ user_id: row.user_id });
        const code = `RESP-${nn(u.i)}`;
        if (!(await Order.findOne({ where: { order_code: code } }))) {
          const p = usable[(u.i - 1) % usable.length];
          const price = Number(p.price_1ml);
          const order = await Order.create({
            user_id: row.user_id, order_code: code, status: 'delivered', total_price: price * 2,
            shipping_name: row.full_name, shipping_phone: row.phone, shipping_address: null, shipping_city: null,
            payment_method: 'QRIS', delivery_method: 'pickup', pickup_store_id: store.store_id,
            courier: null, courier_service: null, shipping_cost: 0, tracking_number: null,
            voucher_code: null, discount_amount: 0, paid_at: new Date(Date.now() - 3 * 86400000)
          });
          await OrderItem.create({
            order_id: order.order_id, product_id: p.product_id, product_name: p.product_name,
            brand: p.brand, size_ml: 1, quantity: 2, price
          });
          newOrders++;
        }
      }
    }
    fs.mkdirSync(path.dirname(outCsv), { recursive: true });
    fs.writeFileSync(outCsv, rows.map(r => r.join(',')).join('\r\n') + '\r\n', 'utf8');
    console.log(`Selesai di database "${dbName}": akun baru ${newUsers}, pesanan delivered baru ${newOrders}.`);
    console.log(`Kredensial (kata sandi acak) ditulis ke: ${outCsv}`);
    console.log('Catatan: kata sandi akun yang sudah ada direset ke nilai baru di berkas tersebut.');
  } catch (e) {
    console.error('Gagal:', e.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
