const request = require('supertest');
const { parseOrigins, clientOrigins, clientUrl } = require('../src/config/clientUrl');

describe('CLIENT_URL', () => {
  const asli = process.env.CLIENT_URL;
  afterEach(() => { process.env.CLIENT_URL = asli; });

  test('daftar dipisah koma: spasi, garis miring akhir, dan isi kosong dirapikan', () => {
    expect(parseOrigins(' https://a.id/ , https://www.a.id,, ')).toEqual(['https://a.id', 'https://www.a.id']);
  });

  test('tautan memakai origin pertama; kosong kembali ke localhost', () => {
    process.env.CLIENT_URL = 'https://a.id,https://www.a.id';
    expect(clientUrl()).toBe('https://a.id');
    process.env.CLIENT_URL = '';
    expect(clientOrigins()).toEqual(['http://localhost:5173']);
  });

  test('CORS mengizinkan origin terdaftar dan menolak yang lain', async () => {
    process.env.CLIENT_URL = 'https://a.id,https://www.a.id';
    let app;
    jest.isolateModules(() => { ({ app } = require('../src/app')); });
    for (const origin of ['https://a.id', 'https://www.a.id']) {
      const res = await request(app).get('/').set('Origin', origin);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    }
    const jahat = await request(app).get('/').set('Origin', 'https://jahat.example');
    expect(jahat.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('backend tidak mengirim HSTS sendiri (diatur Nginx)', async () => {
    const { app } = require('../src/app');
    const res = await request(app).get('/');
    expect(res.headers['strict-transport-security']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
