const express = require('express');
const router = express.Router();
const { checkVoucher, getActiveVouchers, createVoucher, getVouchers, updateVoucher, deleteVoucher } = require('./voucher.controller');
const { authenticate, authorizeAdmin } = require('../../middleware/auth.middleware');
const Voucher = require('./voucher.model');
const { Op } = require('sequelize');

// Publik: satu voucher aktif dengan nilai terbesar untuk banner beranda (tanpa data kuota)
router.get('/highlight', async (req, res) => {
  try {
    const voucher = await Voucher.findOne({
      where: {
        is_active: true,
        [Op.or]: [{ expired_at: null }, { expired_at: { [Op.gt]: new Date() } }],
        used_count: { [Op.lt]: Voucher.sequelize.col('quota') }
      },
      attributes: ['code', 'type', 'value', 'min_purchase', 'max_discount', 'expired_at'],
      order: [['value', 'DESC']]
    });
    return res.status(200).json({ voucher });
  } catch (err) {
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/active', authenticate, getActiveVouchers);
router.post('/check', authenticate, checkVoucher);
router.get('/admin', authenticate, authorizeAdmin, getVouchers);
router.post('/admin', authenticate, authorizeAdmin, createVoucher);
router.put('/admin/:id', authenticate, authorizeAdmin, updateVoucher);
router.delete('/admin/:id', authenticate, authorizeAdmin, deleteVoucher);

module.exports = router;