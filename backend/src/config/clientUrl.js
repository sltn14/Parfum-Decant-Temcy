// CLIENT_URL boleh berisi beberapa origin dipisah koma, mis. "https://toko.id,https://www.toko.id".
// Origin pertama dipakai untuk tautan (email, redirect Google); semuanya diizinkan oleh CORS dan Socket.io.
const parseOrigins = (raw) =>
  String(raw || '').split(',').map(o => o.trim().replace(/\/+$/, '')).filter(Boolean);

const clientOrigins = () => {
  const list = parseOrigins(process.env.CLIENT_URL);
  return list.length ? list : ['http://localhost:5173'];
};
const clientUrl = () => clientOrigins()[0];

module.exports = { parseOrigins, clientOrigins, clientUrl };
