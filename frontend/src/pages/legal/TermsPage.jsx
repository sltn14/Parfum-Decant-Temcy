import LegalLayout, { ContactLinks } from './LegalLayout'

export default function TermsPage() {
  return (
    <LegalLayout
      title="Syarat & Ketentuan"
      intro="Dengan membuat akun atau berbelanja di Decant Temcy, kamu menyetujui ketentuan berikut. Baca dengan teliti sebelum memesan."
    >
      <h2>Tentang layanan</h2>
      <p>Decant Temcy adalah toko daring parfum decant: parfum asli yang dituang dari botol resmi ke botol kecil berukuran 1, 3, 5, atau 10 ml, supaya kamu bisa mencoba sebelum membeli botol penuh. Setiap produk punya harga per ukuran dan stok yang dihitung dalam mililiter.</p>

      <h2>Akun</h2>
      <ul>
        <li>Isi data dengan benar dan perbarui bila berubah.</li>
        <li>Jaga kerahasiaan kata sandi. Aktivitas dari akunmu menjadi tanggung jawabmu.</li>
        <li>Kami dapat menonaktifkan akun yang dipakai untuk penipuan, penyalahgunaan, atau melanggar ketentuan ini.</li>
      </ul>

      <h2>Harga, stok, dan voucher</h2>
      <ul>
        <li>Harga yang berlaku adalah harga yang tampil saat kamu checkout.</li>
        <li>Stok terbatas. Bila stok suatu ukuran tidak cukup, ukuran itu tidak bisa dipesan, dan pesanan untuk produk yang habis ditangguhkan sampai stok tersedia lagi.</li>
        <li>Voucher berlaku sesuai syarat yang tertera pada voucher tersebut, termasuk masa berlaku dan batas penggunaannya.</li>
      </ul>

      <h2>Pembayaran</h2>
      <p>Pembayaran diproses oleh Midtrans. Pesanan diproses setelah pembayaran terkonfirmasi. Pembayaran yang tidak diselesaikan sampai batas waktunya akan kedaluwarsa dan pesanan dibatalkan otomatis, lalu stok dikembalikan.</p>

      <h2>Pengiriman</h2>
      <ul>
        <li>Pesanan dikirim lewat kurir yang kamu pilih saat checkout. Ongkos kirim dihitung dari alamat tujuan.</li>
        <li>Estimasi waktu tiba adalah perkiraan dan bukan jaminan, karena bergantung pada kurir.</li>
        <li>Pastikan alamat dan nomor telepon penerima benar. Kesalahan alamat dari pembeli bukan tanggung jawab kami.</li>
        <li>Kamu bisa memantau status pesanan di halaman Pesanan Saya.</li>
      </ul>

      <h2>Pembatalan dan pengembalian</h2>
      <ul>
        <li>Pesanan dapat dibatalkan sendiri lewat Pesanan Saya selama statusnya masih menunggu pembayaran.</li>
        <li>Karena parfum dituang sesuai pesanan, produk yang sudah dikirim tidak dapat dikembalikan, kecuali barang rusak, bocor, atau tidak sesuai pesanan.</li>
        <li>Untuk kasus itu, hubungi kami lewat kontak di bawah dengan foto atau video bukti. Kami menilai tiap kasus dan menentukan penggantian atau pengembalian dana.</li>
      </ul>

      <h2>Ulasan</h2>
      <p>Ulasan ditulis oleh pembeli yang sudah membeli produk tersebut. Tulis pengalaman yang jujur. Kami dapat menyembunyikan ulasan yang berisi spam, ujaran kebencian, data pribadi, atau promosi pihak lain.</p>

      <h2>Asisten konsultasi parfum</h2>
      <p>Rekomendasi dari asisten dibuat otomatis oleh kecerdasan buatan dan bersifat saran. Jawabannya bisa keliru. Selera wangi dan reaksi kulit berbeda tiap orang, jadi coba ukuran kecil dulu. Bila kamu punya alergi, periksa komposisi produk sebelum memakainya dan tanyakan ke tenaga kesehatan bila perlu.</p>

      <h2>Penggunaan situs</h2>
      <p>Jangan mencoba mengakses data pengguna lain, mengganggu kinerja situs, atau memakai skrip otomatis untuk memborong stok. Konten situs (nama merek, foto, teks) milik Decant Temcy atau pemiliknya masing-masing dan tidak boleh disalin untuk keperluan komersial tanpa izin.</p>

      <h2>Batas tanggung jawab</h2>
      <p>Kami berusaha menjaga situs tetap tersedia dan informasinya akurat, tetapi gangguan teknis atau kesalahan data bisa terjadi. Sejauh diizinkan hukum, tanggung jawab kami atas suatu pesanan terbatas pada nilai pesanan tersebut.</p>

      <h2>Perubahan ketentuan dan hukum yang berlaku</h2>
      <p>Ketentuan ini dapat berubah, dan tanggal pembaruan di atas akan ikut diganti. Ketentuan ini tunduk pada hukum Republik Indonesia. Cara kami mengelola data pribadi dijelaskan di <a href="/privacy">Kebijakan Privasi</a>.</p>

      <h2>Kontak</h2>
      <ContactLinks />
    </LegalLayout>
  )
}
