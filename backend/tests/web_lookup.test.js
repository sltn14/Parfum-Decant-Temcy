// Pencarian web Mincy: Gemini dipalsukan, tanpa database dan tanpa jaringan.
const { lookupPerfume, mentionedProducts, cleanSources, takeQuota, resetQuota } = require('../src/modules/chatbot/webLookup');
const { generateText } = require('../src/modules/chatbot/chatbot.controller');
const { callAiTeamChat, enrichRecommendations } = require('../src/modules/chatbot/aiTeamClient');

const PRODUCTS = [
  { product_id: 1, brand: 'HMNS', product_name: 'Sore', top_notes: 'Orange', main_accords: 'Citrus' },
  { product_id: 2, brand: 'Mykonos', product_name: 'Invade', top_notes: 'Pink Pepper', main_accords: 'Warm Spicy' },
  { product_id: 3, brand: 'Mykonos', product_name: 'Glitch', top_notes: 'Apple', main_accords: 'Fruity' }
];
const GROUNDED = { sources: [{ title: 'tomford.com', url: 'https://vertex.example/a' }], searchHtml: '<div>saran</div>' };
const ask = (generate, extra = {}) => lookupPerfume({
  userId: 7, name: 'Tom Ford Oud Wood', message: 'mirip tom ford oud wood', products: PRODUCTS, systemInstruction: 'SYS', generate, ...extra
});

describe('lookupPerfume', () => {
  beforeEach(() => { process.env.GEMINI_SEARCH = 'true'; resetQuota(); });
  afterEach(() => { for (const k of ['GEMINI_SEARCH', 'GEMINI_SEARCH_DAILY_LIMIT', 'GEMINI_SEARCH_USER_LIMIT']) delete process.env[k]; });

  test('jawaban bersumber diteruskan bersama sumber dan saran pencarian', async () => {
    const generate = jest.fn(async () => ({ text: 'Oud Wood hangat. Coba Invade dari Mykonos.', grounding: GROUNDED }));
    const out = await ask(generate);
    expect(out.products.map(p => p.product_id)).toEqual([2]);
    expect(out.web).toEqual({ sources: [{ title: 'tomford.com', url: 'https://vertex.example/a' }], search_html: '<div>saran</div>' });
    expect(generate.mock.calls[0][0]).toMatchObject({ useSearch: true });
    expect(generate.mock.calls[0][0].prompt).toContain('Invade dari Mykonos');
  });

  test('tanpa sumber atau tidak ditemukan: null, tidak pernah meneruskan tebakan model', async () => {
    expect(await ask(async () => ({ text: 'Menurut saya wanginya manis.', grounding: { sources: [] } }))).toBeNull();
    expect(await ask(async () => ({ text: 'TIDAK_DITEMUKAN', grounding: GROUNDED }))).toBeNull();
  });

  test('nonaktif secara bawaan: Gemini tidak dipanggil', async () => {
    delete process.env.GEMINI_SEARCH;
    const generate = jest.fn();
    expect(await ask(generate)).toBeNull();
    expect(generate).not.toHaveBeenCalled();
  });

  test('batas per pengguna dan per hari', () => {
    process.env.GEMINI_SEARCH_USER_LIMIT = '2';
    process.env.GEMINI_SEARCH_DAILY_LIMIT = '3';
    const d = new Date('2027-01-05T10:00:00Z');
    expect([takeQuota(1, d), takeQuota(1, d), takeQuota(1, d), takeQuota(2, d), takeQuota(3, d)]).toEqual([true, true, false, true, false]);
    expect(takeQuota(1, new Date('2027-01-06T10:00:00Z'))).toBe(true);
  });

  test('kartu produk hanya bila nama dan brand disebut ("sore hari" bukan produk Sore)', () => {
    expect(mentionedProducts('Cocok dipakai sore hari.', PRODUCTS)).toEqual([]);
    expect(mentionedProducts('Glitch (Mykonos) lalu Invade (Mykonos)', PRODUCTS).map(p => p.product_id)).toEqual([3, 2]);
  });

  test('sumber dengan skema berbahaya dan duplikat dibuang', () => {
    expect(cleanSources([{ title: 'x', url: 'javascript:alert(1)' }, { title: 'a', url: 'https://a.id/1' }, { title: 'a', url: 'https://a.id/2' }]))
      .toEqual([{ title: 'a', url: 'https://a.id/1' }]);
  });
});

test('generateText menyertakan grounding hanya saat memakai pencarian', async () => {
  const ai = { models: { generateContent: jest.fn(async () => ({
    text: 'ok', candidates: [{ groundingMetadata: { groundingChunks: [{ web: { uri: 'https://a.id', title: 'a.id' } }], searchEntryPoint: { renderedContent: '<b>s</b>' } } }]
  })) } };
  const opts = { prompt: 'x', models: ['m'], timeoutMs: 50, retries: 0, mode: 'generate' };
  expect(await generateText(ai, opts)).toEqual({ text: 'ok', model: 'm' });
  expect((await generateText(ai, { ...opts, useSearch: true })).grounding).toEqual({ sources: [{ title: 'a.id', url: 'https://a.id' }], searchHtml: '<b>s</b>' });
});

test('produk tanpa skor tidak ditampilkan sebagai kecocokan 0%', async () => {
  const Model = { findAll: async () => [{ product_id: 1 }] };
  expect((await enrichRecommendations([{ product_id: 1, match_percent: null }], Model))[0].match_percent).toBeNull();
});

test('nama parfum tak dikenal dari chatbot diteruskan', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ reply: 'belum punya', unknown_perfume: ' Tom Ford Oud Wood ' }) });
  expect((await callAiTeamChat({ url: 'http://h', apiKey: 'k', sessionId: 's', message: 'm', fetchImpl })).unknownPerfume).toBe('Tom Ford Oud Wood');
});
