const request = require('supertest');
const { describeDb, closeDb, createUser, createProduct, resetDb, authHeader } = require('./helpers/db');

describeDb('harga modal hanya untuk admin', () => {
  let app, admin, pelanggan, p;
  beforeAll(async () => {
    ({ app } = require('../src/app'));
    await resetDb();
    admin = await createUser('admin'); pelanggan = await createUser('customer', { pref_gender: 'Male' });
    p = await createProduct({ cost_price_per_ml: 4321, gender: 'Male', concentration: 'EDP' });
    await createProduct({ cost_price_per_ml: 4321, gender: 'Male', concentration: 'EDP' });
    const h = authHeader(pelanggan);
    await request(app).post('/api/cart').set(h).send({ product_id: p.product_id, size_ml: 1 });
    await request(app).post('/api/favorites/toggle').set(h).send({ product_id: p.product_id });
  });
  afterAll(async () => { await closeDb(); });

  test.each([
    '/products', '/products/ID', '/recommendations/popular', '/recommendations/gender/Male', '/recommendations/similar/ID',
    '/recommendations/concentration/EDP', '/recommendations/personalized', '/cart', '/favorites'
  ])('%s tidak memuat harga modal', async (path) => {
    const res = await request(app).get('/api' + path.replace('ID', p.product_id)).set(authHeader(pelanggan));
    expect(res.status).toBe(200);
    expect(res.text).toContain('price_1ml'); // produknya memang ikut terkirim
    expect(res.text).not.toMatch(/cost_price|4321/);
  });

  test('admin tetap menerimanya, pelanggan tidak bisa membuka daftar admin', async () => {
    const res = await request(app).get('/api/products/admin/all').set(authHeader(admin));
    expect(res.body.products[0].cost_price_per_ml).toBe(4321);
    expect((await request(app).get('/api/products/admin/all').set(authHeader(pelanggan))).status).toBe(403);
  });
});
