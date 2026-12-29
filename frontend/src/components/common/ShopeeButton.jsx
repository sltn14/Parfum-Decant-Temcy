import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import api from '../../api/axios'
import { SHOPEE_MODE, SHOPEE_ENABLED } from '../../config/shopee'

// Tautan ke produk yang sama di Shopee. Hanya tampil bila diaktifkan dan admin sudah mengisi tautannya.
export default function ShopeeButton({ productId }) {
  const [state, setState] = useState({ id: null, url: null }) // id = produk yang datanya sudah dimuat

  useEffect(() => {
    if (!SHOPEE_ENABLED) return undefined
    let active = true
    api.get(`/products/${productId}/links`)
      .then(res => { if (active) setState({ id: productId, url: res.data.shopee_url }) })
      .catch(() => { if (active) setState({ id: productId, url: null }) })
    return () => { active = false }
  }, [productId])

  if (!SHOPEE_ENABLED || state.id !== productId) return null
  if (!state.url) {
    return SHOPEE_MODE === 'only'
      ? <p className="shopee-note">Tautan Shopee untuk parfum ini belum tersedia.</p>
      : null
  }
  return (
    <div>
      <a href={state.url} target="_blank" rel="noopener noreferrer"
        className={`shopee-btn${SHOPEE_MODE === 'only' ? ' is-main' : ''}`}>
        Beli di Shopee <ExternalLink size={15} aria-hidden="true" />
        <span className="sr-only">(membuka tab baru)</span>
      </a>
      <p className="shopee-note">Harga, ongkir, dan stok mengikuti yang tertera di Shopee.</p>
    </div>
  )
}
