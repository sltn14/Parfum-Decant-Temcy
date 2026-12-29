const request = require('supertest');
const { describeDb, closeDb } = require('./helpers/db');
const googleWeb = require('../src/modules/auth/googleWeb');

describe('kode sekali pakai login Google', () => {
  test('hanya berlaku sekali, untuk browser yang sama, dan selama 60 detik', () => {
    const now = Date.now();
    const a = googleWeb.issueCode(5, 'state-a', now);
    expect(googleWeb.redeemCode(a, 'state-a', now)).toBe(5);
    expect(googleWeb.redeemCode(a, 'state-a', now)).toBeNull();
    expect(googleWeb.redeemCode(googleWeb.issueCode(5, 'state-a', now), 'state-lain', now)).toBeNull();
    expect(googleWeb.redeemCode(googleWeb.issueCode(5, 'state-a', now), undefined, now)).toBeNull();
    expect(googleWeb.redeemCode(googleWeb.issueCode(5, 'state-a', now), 'state-a', now + 61000)).toBeNull();
    expect(googleWeb.redeemCode(undefined, 'state-a')).toBeNull();
  });
});

describeDb('login Google website', () => {
  let app, User, passport;
  beforeAll(() => {
    ({ app } = require('../src/app'));
    User = require('../src/modules/auth/user.model');
    passport = require('../src/config/passport');
    const Strategy = require('passport-google-oauth20').Strategy;
    jest.spyOn(require('../src/utils/systemConfig'), 'getConfig');
    // Strategi asli, tetapi pertukaran dengan server Google dipalsukan
    const s = new Strategy({ clientID: 'id', clientSecret: 'x', callbackURL: 'https://toko.test/api/auth/google/callback' }, () => {});
    const asli = s.authenticate.bind(s);
    s.authenticate = function (req, options) {
      if (!req.query.code) return asli.call(Object.assign(s, { redirect: this.redirect }), req, options);
      return this.success(app.locals.googleUser);
    };
    passport.use('google', s);
  });
  afterAll(async () => { await closeDb(); });

  test('tanpa state yang cocok ditolak, dan kode asal ditolak', async () => {
    process.env.GOOGLE_CLIENT_ID = 'id'; process.env.GOOGLE_CLIENT_SECRET = 'x';
    const strategi = passport._strategies.google;
    await passport.loadGoogleStrategy();   // menandai Google siap
    passport.use('google', strategi);

    const mulai = await request(app).get('/api/auth/google');
    const state = new URL(mulai.headers.location).searchParams.get('state');
    const cookie = mulai.headers['set-cookie'][0].split(';')[0];
    expect(mulai.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    expect(state).toHaveLength(48);

    const palsu = await request(app).get(`/api/auth/google/callback?code=g&state=${state}`);
    expect(palsu.headers.location).toMatch(/\/login\?error=google$/);

    app.locals.googleUser = await User.create({ full_name: 'Tes Google', email: `g${Date.now()}@tes.test`, google_id: `${Date.now()}`, is_verified: true });
    const balik = await request(app).get(`/api/auth/google/callback?code=g&state=${state}`).set('Cookie', cookie);
    const url = new URL(balik.headers.location);
    expect(url.searchParams.get('token')).toBeNull();
    const code = url.searchParams.get('code');

    const curi = await request(app).post('/api/auth/google/exchange').send({ code: 'x'.repeat(64) }).set('Cookie', cookie);
    expect(curi.status).toBe(401);
    const tukar = await request(app).post('/api/auth/google/exchange').send({ code }).set('Cookie', cookie);
    expect(tukar.status).toBe(200);
    expect(tukar.body.user.email).toBe(app.locals.googleUser.email);
    expect(tukar.body.user.password).toBeUndefined();
    expect(tukar.body.user.google_id).toBeUndefined();
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tukar.body.token}`);
    expect(me.status).toBe(200);
    expect((await request(app).post('/api/auth/google/exchange').send({ code }).set('Cookie', cookie)).status).toBe(401);
  });
});
