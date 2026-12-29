const Product = require('./product.model');
const ProductLink = require('./product_link.model');
const { audit } = require('../../utils/audit');

const SHOPEE_HOSTS = ['shopee.co.id', 'shope.ee'];

// Hanya https dan hanya domain Shopee, supaya tombol tidak bisa diarahkan ke situs lain
const cleanShopeeUrl = (raw) => {
  try {
    const url = new URL(String(raw).trim());
    const host = url.hostname.toLowerCase();
    const known = SHOPEE_HOSTS.some(h => host === h || host.endsWith(`.${h}`));
    if (url.protocol !== 'https:' || !known || url.username || url.port || url.href.length > 500) return null;
    return url.href;
  } catch { return null; }
};

const validId = (raw) => (/^\d{1,9}$/.test(String(raw)) ? Number(raw) : null);

const getLinks = async (req, res) => {
  try {
    const id = validId(req.params.id);
    const link = id && await ProductLink.findByPk(id);
    return res.status(200).json({ shopee_url: link?.shopee_url || null });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

// shopee_url kosong = hapus tautan
const setLinks = async (req, res) => {
  try {
    const id = validId(req.params.id);
    const product = id && await Product.findByPk(id);
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });

    const raw = String(req.body.shopee_url ?? '').trim();
    const url = raw ? cleanShopeeUrl(raw) : null;
    if (raw && !url) {
      return res.status(400).json({ message: 'Tautan harus dari Shopee, misalnya https://shopee.co.id/...' });
    }

    const before = (await ProductLink.findByPk(id))?.shopee_url || null;
    if (before !== url) {
      if (url) await ProductLink.upsert({ product_id: id, shopee_url: url });
      else await ProductLink.destroy({ where: { product_id: id } });
      await audit(req, { action: 'update', entity: 'product', entityId: id,
        message: `Tautan Shopee ${url ? 'diubah' : 'dihapus'}: ${product.brand} ${product.product_name}`,
        before: { shopee_url: before }, after: { shopee_url: url } });
    }
    return res.status(200).json({ shopee_url: url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getLinks, setLinks, cleanShopeeUrl };
