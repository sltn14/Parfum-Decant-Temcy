const Product = require('../products/product.model');
const Order = require('../orders/order.model');
const OrderItem = require('../orders/order_item.model');
const { Op } = require('sequelize');
const sequelize = require('../../config/database');

// Rekomendasi produk terlaris
const getPopular = async (req, res) => {
  try {
    const products = await Product.findAll({
      attributes: Product.PUBLIC_ATTRIBUTES,
      where: { is_active: true },
      order: [['sold_count', 'DESC']],
      limit: 8
    });
    return res.status(200).json({ products });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

// Rekomendasi berdasarkan gender
const getByGender = async (req, res) => {
  try {
    const { gender } = req.params;
    const validGender = ['Male', 'Female', 'Unisex'];

    if (!validGender.includes(gender)) {
      return res.status(400).json({ message: 'Gender tidak valid' });
    }

    const products = await Product.findAll({
      attributes: Product.PUBLIC_ATTRIBUTES,
      where: {
        is_active: true,
        gender: { [Op.in]: [gender, 'Unisex'] }
      },
      order: [['sold_count', 'DESC']],
      limit: 8
    });

    return res.status(200).json({ products });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

// Rekomendasi berdasarkan accords (mirip produk yang dilihat)
const getSimilar = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.productId);
    if (!product) return res.status(404).json({ message: 'Produk tidak ditemukan' });

    // Ambil accord pertama sebagai basis
    const mainAccord = product.main_accords?.split(',')[0]?.trim();

    const similar = await Product.findAll({
      attributes: Product.PUBLIC_ATTRIBUTES,
      where: {
        is_active: true,
        product_id: { [Op.ne]: product.product_id },
        ...(mainAccord && {
          main_accords: { [Op.iLike]: `%${mainAccord}%` }
        })
      },
      order: [['sold_count', 'DESC']],
      limit: 6
    });

    return res.status(200).json({ products: similar });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

// Rekomendasi personal: skor kecocokan terhadap preferensi user (gender, aroma, ketahanan).
// Aturan sederhana (content-based), bukan model pembelajaran mesin.
const LONGEVITY_RANGE = {
  pendek: (h) => h < 4,
  sedang: (h) => h >= 4 && h <= 8,
  lama: (h) => h > 8
};
const LONGEVITY_LABEL = { pendek: 'ketahanan < 4 jam', sedang: 'ketahanan 4-8 jam', lama: 'ketahanan > 8 jam' };
const GENDER_LABEL = { Male: 'untuk pria', Female: 'untuk wanita', Unisex: 'unisex' };

const getPersonalized = async (req, res) => {
  try {
    const User = require('../auth/user.model');
    const user = await User.findByPk(req.user.user_id);

    const prefGender = user.pref_gender || null;
    const prefAroma = (user.pref_aroma || '').trim().toLowerCase();
    const prefLongevity = LONGEVITY_RANGE[user.pref_longevity] ? user.pref_longevity : null;
    const hasPreferences = !!(prefGender || prefAroma || prefLongevity);

    const popularFallback = async () => {
      const popular = await Product.findAll({
        attributes: Product.PUBLIC_ATTRIBUTES,
        where: { is_active: true },
        order: [['sold_count', 'DESC']],
        limit: 8
      });
      return res.status(200).json({ products: popular, type: 'popular', has_preferences: hasPreferences });
    };

    if (!hasPreferences) return popularFallback();

    const where = { is_active: true };
    if (prefGender === 'Male' || prefGender === 'Female') {
      where.gender = { [Op.in]: [prefGender, 'Unisex'] };
    }

    // Produk yang sudah pernah dibeli tidak direkomendasikan lagi
    const userOrders = await OrderItem.findAll({
      include: [{ model: Order, where: { user_id: req.user.user_id } }],
      attributes: ['product_id']
    });
    const boughtIds = userOrders.map((item) => item.product_id);
    if (boughtIds.length > 0) where.product_id = { [Op.notIn]: boughtIds };

    const candidates = await Product.findAll({
      attributes: Product.PUBLIC_ATTRIBUTES,
      where,
      order: [['sold_count', 'DESC']],
      limit: 300
    });

    // Urutan: gender yang persis sama dengan preferensi didahulukan, Unisex sesudahnya.
    // Di dalam tiap kelompok, urut berdasarkan kecocokan aroma/ketahanan lalu terlaris.
    const scored = candidates.map((p) => {
      let taste = 0;
      const reasons = [];

      if (prefAroma) {
        const accords = (p.main_accords || '').toLowerCase().split(',').map((a) => a.trim());
        if (accords.some((a) => a.includes(prefAroma))) {
          taste += 3;
          reasons.push(`aroma ${user.pref_aroma}`);
        }
      }
      if (prefLongevity && p.longevity_hours != null && LONGEVITY_RANGE[prefLongevity](p.longevity_hours)) {
        taste += 2;
        reasons.push(LONGEVITY_LABEL[prefLongevity]);
      }

      const exactGender = !!prefGender && prefGender !== 'Unisex' && p.gender === prefGender;
      if (exactGender) reasons.push(GENDER_LABEL[p.gender]);
      else if (prefGender && p.gender === 'Unisex') reasons.push(GENDER_LABEL.Unisex);

      return { p, taste, reasons, tier: exactGender ? 0 : 1 };
    })
      // Gender persis cocok boleh tampil walau aroma tak cocok; Unisex hanya jika selera cocok
      .filter((x) => x.tier === 0 || x.taste > 0)
      .sort((a, b) => a.tier - b.tier || b.taste - a.taste || (b.p.sold_count || 0) - (a.p.sold_count || 0))
      .slice(0, 8);

    if (scored.length === 0) return popularFallback();

    return res.status(200).json({
      products: scored.map(({ p, reasons }) => ({ ...p.toJSON(), match_reasons: reasons })),
      type: 'personalized',
      has_preferences: true,
      based_on: { gender: user.pref_gender, aroma: user.pref_aroma, longevity: user.pref_longevity }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

// Rekomendasi berdasarkan concentration
const getByConcentration = async (req, res) => {
  try {
    const { concentration } = req.params;

    const products = await Product.findAll({
      attributes: Product.PUBLIC_ATTRIBUTES,
      where: { is_active: true, concentration },
      order: [['sold_count', 'DESC']],
      limit: 8
    });

    return res.status(200).json({ products });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getPopular, getByGender, getSimilar, getPersonalized, getByConcentration };