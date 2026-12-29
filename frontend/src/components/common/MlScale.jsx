import { useState } from 'react'

// Penggaris ukuran decant (motif identitas, lihat DESIGN.md). Jarak antar garis sebanding dengan ukurannya.
// Jumlah semprotan memakai perkiraan umum 0,05 sampai 0,1 ml per semprot.
const SIZES = [
  { ml: 1, sprays: '10 sampai 20', use: 'Cukup untuk mengenal wanginya.' },
  { ml: 3, sprays: '30 sampai 60', use: 'Cukup untuk mencoba di beberapa suasana.' },
  { ml: 5, sprays: '50 sampai 100', use: 'Pas untuk pemakaian rutin.' },
  { ml: 10, sprays: '100 sampai 200', use: 'Untuk wangi yang sudah kamu suka.' }
]
const position = (ml) => ((ml - 1) / 9) * 100

export default function MlScale() {
  const [picked, setPicked] = useState(SIZES[1])
  return (
    <fieldset className="ml-pick">
      <legend>Pilih ukuran untuk melihat perkiraan isinya</legend>
      <div className="ml-line">
        <span className="ml-fill" style={{ transform: `scaleX(${Math.max(position(picked.ml), 1.5) / 100})` }} />
        {SIZES.map(size => (
          <label key={size.ml} style={{ left: `${position(size.ml)}%` }} className={size === picked ? 'is-on' : ''}>
            <input type="radio" name="ukuran-decant" checked={size === picked} onChange={() => setPicked(size)} />
            <span>{size.ml} ml</span>
          </label>
        ))}
      </div>
      <p aria-live="polite"><strong>Sekitar {picked.sprays} semprotan.</strong> {picked.use}</p>
    </fieldset>
  )
}
