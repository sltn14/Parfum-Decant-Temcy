const { DataTypes } = require('sequelize');
const sequelize = require('../../config/database');

// Tautan toko luar per produk. Sengaja tabel terpisah: menambah kolom di products akan mengubah isi
// respons GET /api/products, salah satu endpoint yang diuji pada penelitian kinerja.
const ProductLink = sequelize.define('ProductLink', {
  product_id: { type: DataTypes.INTEGER, primaryKey: true },
  shopee_url: { type: DataTypes.STRING(500), allowNull: false }
}, { tableName: 'product_links', timestamps: true });

module.exports = ProductLink;
