# DESIGN.md: Decant Temcy

Sumber arah: Brand Guidelines Decant Temcy (PDF). Ukuran jual: 1, 3, 5, 10 ml.

Dial: ENERGY 2 / RHYTHM 3 / MOTION 1

## Identitas
- Hitam `#000000` dan merah `#F02E29` sebagai warna utama. Oxblood `#830E0B` hanya untuk blok besar (banner chatbot).
- Netral hangat untuk permukaan: kartu `#121010`, elevated `#1a1717` (gelap); `#faf8f7`, `#f1eeec` (terang).
- Merah sebagai teks memakai token terpisah: `--accent-red-text` (gelap `#F4423D`, terang `#A2120E`). Merah sebagai latar tombol berteks putih memakai `--accent-red-solid` `#E11D18` (4.78:1).
- Huruf: Montserrat (sesuai guideline), satu keluarga, dihosting sendiri (`public/fonts`). Alasan: konsisten dengan guideline dan tidak menunggu server lain.
- Motif identitas: penggaris ukuran decant 1 / 3 / 5 / 10 ml (`MlScale`, bisa dipilih untuk melihat perkiraan semprotan) dan ikon botol `BottleIcon`. Keduanya berasal dari produk (ukuran decant), bukan dekorasi.

## Aturan pakai
- Permukaan solid. Blur hanya untuk navbar utama (satu elemen).
- Tidak ada glow, orb, mesh, atau gradasi dekoratif. Bayangan hanya untuk elemen yang terangkat (dropdown, modal).
- Gerak: hanya respons ke aksi dan indikator muat (spinner, skeleton, titik mengetik). Tidak ada animasi berulang yang dekoratif. Carousel hero berhenti saat hover/fokus dan mati di `prefers-reduced-motion`.
- Teks sentence case. Huruf kapital hanya untuk label kecil di panel admin.
- Ikon: lucide untuk fungsi umum, `BottleIcon` milik sendiri untuk produk. Tanpa emoji di UI.
- Panah pada tombol tidak dipakai kecuali ada arah nyata (carousel).
- Pembeda produk tanpa foto: ikon botol, bukan ilustrasi.

## Yang sengaja belum diubah
- Tipografi kapital admin/sysadmin.
- Backend masih menerima ukuran 2 ml (kolom `price_2ml`); UI sudah 1/3/5/10.
