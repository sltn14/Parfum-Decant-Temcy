// Uji unit verifikasi ID token Google mobile. Tanpa jaringan dan tanpa DB:
// fetch dipalsukan, model User dan jsonwebtoken di-mock.
jest.mock('../src/modules/auth/user.model', () => ({}));
jest.mock('jsonwebtoken', () => ({ sign: jest.fn() }));

process.env.GOOGLE_MOBILE_CLIENT_IDS = 'android-id,ios-id';
const { verifyIdToken } = require('../src/modules/auth/googleMobile.controller');

const mockFetch = (body, ok = true) => { global.fetch = jest.fn(async () => ({ ok, json: async () => body })); };
const valid = () => ({
  aud: 'android-id', iss: 'https://accounts.google.com',
  exp: String(Math.floor(Date.now() / 1000) + 600),
  email: 'a@b.com', email_verified: 'true', sub: '123'
});

describe('verifyIdToken (Google mobile)', () => {
  test('token valid diterima', async () => {
    mockFetch(valid());
    expect(await verifyIdToken('x')).toBeTruthy();
  });
  test('audience asing ditolak', async () => {
    mockFetch({ ...valid(), aud: 'other' });
    expect(await verifyIdToken('x')).toBeNull();
  });
  test('token kedaluwarsa ditolak', async () => {
    mockFetch({ ...valid(), exp: String(Math.floor(Date.now() / 1000) - 5) });
    expect(await verifyIdToken('x')).toBeNull();
  });
  test('email belum terverifikasi ditolak', async () => {
    mockFetch({ ...valid(), email_verified: 'false' });
    expect(await verifyIdToken('x')).toBeNull();
  });
  test('issuer salah ditolak', async () => {
    mockFetch({ ...valid(), iss: 'evil.com' });
    expect(await verifyIdToken('x')).toBeNull();
  });
  test('respons Google non-200 ditolak', async () => {
    mockFetch({}, false);
    expect(await verifyIdToken('x')).toBeNull();
  });
});
