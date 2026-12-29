const fs = require('fs');
const request = require('supertest');
const { describeDb, closeDb, createUser, createProduct, resetDb, authHeader } = require('./helpers/db');

describeDb('unggah foto produk', () => {
  let app, admin, p;
  const kirim = (isi, opsi) => request(app).put(`/api/products/${p.product_id}`).set(authHeader(admin)).attach('image', isi, opsi);
  beforeAll(async () => {
    ({ app } = require('../src/app'));
    await resetDb();
    admin = await createUser('admin'); p = await createProduct();
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => { await closeDb(); });

  test('format dan ukuran yang ditolak dijawab 400 dengan alasannya', async () => {
    const avif = await kirim(Buffer.from('x'), { filename: 'a.avif', contentType: 'image/avif' });
    expect([avif.status, avif.body.message]).toEqual([400, 'Format foto tidak didukung. Gunakan JPG, PNG, atau WEBP']);
    const besar = await kirim(Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'a.png', contentType: 'image/png' });
    expect([besar.status, besar.body.message]).toEqual([400, 'Ukuran foto maksimal 5 MB']);
  });

  test('folder tidak bisa ditulis: pesannya menyebut izin folder', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const asli = fs.createWriteStream;
    jest.spyOn(fs, 'createWriteStream').mockImplementation((file, ...a) => asli(`/tidak-ada/${file}`, ...a));
    const res = await kirim(Buffer.from('x'), { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(500);
    expect(res.body.message).toMatch(/izin folder uploads/);
  });
});
