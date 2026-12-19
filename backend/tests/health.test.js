const request = require('supertest');
const { describeDb, closeDb } = require('./helpers/db');

describeDb('Health check', () => {
  let app;
  beforeAll(() => { ({ app } = require('../src/app')); });
  afterAll(async () => { await closeDb(); });

  test('GET /api/health menjawab 200 dengan status ok tanpa login', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
