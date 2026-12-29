const request = require('supertest');
const { describeDb, closeDb, createUser, createProduct, resetDb, authHeader } = require('./helpers/db');
const { cleanShopeeUrl } = require('../src/modules/products/productLink.controller');

test('hanya tautan https Shopee yang diterima', () => {
  expect(cleanShopeeUrl(' https://shopee.co.id/Invade-i.1.2 ')).toBe('https://shopee.co.id/Invade-i.1.2');
  expect(cleanShopeeUrl('https://s.shopee.co.id/abc')).toBe('https://s.shopee.co.id/abc');
  expect(cleanShopeeUrl('https://shope.ee/abc')).toBe('https://shope.ee/abc');
  for (const x of ['http://shopee.co.id/a', 'https://shopee.co.id.jahat.com/a', 'https://jahatshopee.co.id/a',
    'https://a@shopee.co.id/x', 'javascript:alert(1)', 'shopee.co.id/a', '']) expect(cleanShopeeUrl(x)).toBeNull();
});

describeDb('tautan Shopee dan daftar brand', () => {
  let app, admin, pelanggan, p;
  beforeAll(async () => {
    ({ app } = require('../src/app'));
    await resetDb();
    await require('../src/modules/products/product_link.model').sync();
    admin = await createUser('admin'); pelanggan = await createUser('customer');
    p = await createProduct({ brand: 'Brand Aktif', product_name: 'A', price_1ml: 1000, is_active: true });
    await createProduct({ brand: 'Brand Aktif', product_name: 'B', price_1ml: 1000, is_active: true });
    await createProduct({ brand: 'Brand Nonaktif', product_name: 'C', price_1ml: 1000, is_active: false });
  });
  afterAll(async () => { await closeDb(); });

  test('admin mengisi dan menghapus, pelanggan ditolak', async () => {
    const url = `/api/products/${p.product_id}/links`;
    expect((await request(app).get(url)).body).toEqual({ shopee_url: null });
    expect((await request(app).put(url).set(authHeader(pelanggan)).send({ shopee_url: 'https://shopee.co.id/x' })).status).toBe(403);
    expect((await request(app).put(url).set(authHeader(admin)).send({ shopee_url: 'https://contoh.com/x' })).status).toBe(400);
    expect((await request(app).put(url).set(authHeader(admin)).send({ shopee_url: 'https://shopee.co.id/x' })).status).toBe(200);
    expect((await request(app).get(url)).body.shopee_url).toBe('https://shopee.co.id/x');
    await request(app).put(url).set(authHeader(admin)).send({ shopee_url: '' });
    expect((await request(app).get(url)).body.shopee_url).toBeNull();
  });

  test('daftar brand hanya dari produk aktif, tanpa duplikat; isi GET /products tidak berubah', async () => {
    const { brands } = (await request(app).get('/api/products/brands')).body;
    expect(brands.filter(b => b === 'Brand Aktif')).toHaveLength(1);
    expect(brands).not.toContain('Brand Nonaktif');
    expect((await request(app).get('/api/products?limit=1')).body.products[0]).not.toHaveProperty('shopee_url');
  });
});
