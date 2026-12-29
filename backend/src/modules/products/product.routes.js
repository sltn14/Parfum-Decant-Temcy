const express = require('express')
const router = express.Router()
const {
  getProducts, getProduct, getAccords, getBrands, createProduct,
  updateProduct, deleteProduct, updateStock, getAllProductsAdmin
} = require('./product.controller')
const { getLinks, setLinks } = require('./productLink.controller')
const { authenticate, authorizeAdmin } = require('../../middleware/auth.middleware')
const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/products/'),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
    cb(null, unique + path.extname(file.originalname))
  }
})

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(Object.assign(new Error('Format foto tidak didukung. Gunakan JPG, PNG, atau WEBP'), { status: 400 }), false)
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB untuk foto produk
})

// Kegagalan unggah dijawab dengan alasan yang bisa dibaca admin, bukan halaman error 500
const uploadImage = (req, res, next) => upload.single('image')(req, res, (err) => {
  if (!err) return next()
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ukuran foto maksimal 5 MB' })
  if (err.status === 400) return res.status(400).json({ message: err.message })
  if (err instanceof multer.MulterError) return res.status(400).json({ message: 'Unggahan foto tidak valid' })
  console.error('Unggah foto produk gagal:', err.message)
  const noAccess = ['EACCES', 'EPERM', 'EROFS', 'ENOENT'].includes(err.code)
  return res.status(500).json({
    message: noAccess ? 'Server tidak bisa menulis ke folder foto. Periksa izin folder uploads.' : 'Foto gagal disimpan di server'
  })
})

// ⚠️ PENTING: route spesifik HARUS di atas route dinamis /:id
router.get('/admin/all', authenticate, authorizeAdmin, getAllProductsAdmin)

// Public
router.get('/', getProducts)
router.get('/accords', getAccords) // sebelum '/:id'
router.get('/brands', getBrands) // sebelum '/:id'
router.get('/:id/links', getLinks)
router.get('/:id', getProduct)

// Admin
router.post('/', authenticate, authorizeAdmin, uploadImage, createProduct)
router.put('/:id', authenticate, authorizeAdmin, uploadImage, updateProduct)
router.put('/:id/links', authenticate, authorizeAdmin, setLinks)
router.delete('/:id', authenticate, authorizeAdmin, deleteProduct)
router.patch('/:id/stock', authenticate, authorizeAdmin, updateStock)

module.exports = router