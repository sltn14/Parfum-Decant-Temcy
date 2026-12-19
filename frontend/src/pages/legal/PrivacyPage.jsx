import LegalLayout, { ContactLinks } from './LegalLayout'

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Kebijakan Privasi"
      intro="Halaman ini menjelaskan data apa yang dikumpulkan Decant Temcy, untuk apa data itu dipakai, dan apa yang bisa kamu lakukan terhadapnya. Kami menulisnya berdasarkan cara kerja situs yang sebenarnya."
    >
      <h2>Siapa yang mengelola data ini</h2>
      <p>Tim Decant Temcy mengelola situs ini dan menentukan bagaimana data kamu diproses. Pertanyaan tentang data pribadi bisa disampaikan lewat kontak di bagian akhir halaman ini.</p>

      <h2>Data yang kami simpan</h2>
      <ul>
        <li><strong>Akun:</strong> nama lengkap, email, nomor telepon, foto profil, dan kata sandi. Kata sandi disimpan sebagai hash, jadi kami tidak bisa membacanya. Kamu juga bisa mengisi tanggal lahir, jenis kelamin, nama pengguna, dan bio secara opsional.</li>
        <li><strong>Preferensi aroma:</strong> pilihan gender wangi, golongan aroma, dan ketahanan yang kamu isi, dipakai untuk rekomendasi.</li>
        <li><strong>Masuk dengan Google:</strong> bila kamu memilih opsi ini, kami menerima nama, email, dan ID akun Google. Kata sandi Google kamu tidak pernah sampai ke kami.</li>
        <li><strong>Alamat pengiriman:</strong> nama penerima, nomor telepon, provinsi, kota, kecamatan, kode pos, dan detail alamat.</li>
        <li><strong>Transaksi:</strong> isi keranjang, pesanan (produk, ukuran, jumlah, total, voucher, kurir), status pembayaran dan pengiriman, serta riwayat pelacakan.</li>
        <li><strong>Aktivitas di situs:</strong> favorit, ulasan yang kamu tulis, dan notifikasi.</li>
        <li><strong>Catatan administrasi:</strong> tindakan penting oleh admin dan sysadmin (misalnya mengubah status pesanan) dicatat untuk keamanan dan penelusuran.</li>
      </ul>

      <h2>Percakapan dengan asisten konsultasi</h2>
      <p>Pesan yang kamu tulis ke asisten konsultasi parfum dikirim ke layanan kecerdasan buatan yang kami pakai, bersama konteks katalog produk, supaya ia bisa menjawab. Server kami menyimpan riwayat singkat percakapan (hingga 20 pesan terakhir per sesi) hanya di memori untuk menjaga alur jawaban, bukan di basis data. Jangan menulis data pribadi yang sensitif di kolom ini.</p>

      <h2>Untuk apa data dipakai</h2>
      <ul>
        <li>Membuat dan mengamankan akun kamu.</li>
        <li>Memproses pesanan, pembayaran, dan pengiriman.</li>
        <li>Mengirim email penting, misalnya tautan atur ulang kata sandi.</li>
        <li>Menampilkan rekomendasi parfum dari preferensi dan riwayat kamu.</li>
        <li>Mencegah penyalahgunaan, misalnya pembatasan percobaan masuk yang berulang.</li>
        <li>Situs ini juga dipakai dalam penelitian akademik tentang kinerja dan kegunaan. Hasil kuesioner dilaporkan secara agregat, tanpa menampilkan identitas peserta.</li>
      </ul>

      <h2>Pihak lain yang menerima data</h2>
      <p>Kami tidak menjual data kamu. Data hanya dibagikan sejauh dibutuhkan agar layanan berjalan:</p>
      <ul>
        <li><strong>Midtrans</strong> memproses pembayaran. Nomor kartu atau akun pembayaran kamu dimasukkan di halaman Midtrans, dan kami tidak menyimpannya.</li>
        <li><strong>RajaOngkir (Komerce)</strong> menghitung ongkos kirim dari tujuan pengiriman.</li>
        <li><strong>Kurir</strong> menerima nama, nomor telepon, dan alamat penerima lewat toko untuk mengantar pesanan.</li>
        <li><strong>Google</strong> melayani proses masuk dengan akun Google.</li>
        <li><strong>Penyedia layanan AI</strong> (misalnya Google Gemini atau Groq) memproses pesan di asisten konsultasi, atau layanan chatbot yang dikelola tim kami.</li>
        <li><strong>Penyedia email</strong> mengirim pesan dari sistem.</li>
        <li>Admin toko dapat melihat data pesanan dan alamat untuk memprosesnya.</li>
      </ul>

      <h2>Cookie dan penyimpanan di peramban</h2>
      <p>Saat masuk, kami menyimpan token sesi sebagai cookie <code>token</code> (httpOnly, berlaku 7 hari) dan di penyimpanan peramban: <code>localStorage</code> bila kamu memilih untuk diingat, atau <code>sessionStorage</code> bila tidak. Pilihan tema terang atau gelap juga disimpan di peramban. Kami tidak memasang cookie iklan.</p>

      <h2>Berapa lama data disimpan</h2>
      <p>Data akun dan transaksi disimpan selama akun aktif dan selama dibutuhkan untuk pencatatan pesanan. Riwayat percakapan asisten tidak disimpan permanen. Cadangan basis data disimpan terbatas dan dihapus berkala.</p>

      <h2>Hak kamu</h2>
      <ul>
        <li>Melihat dan mengubah data akun, alamat, dan preferensi di halaman Profil.</li>
        <li>Meminta salinan data atau penghapusan akun dan data pribadi lewat kontak di bawah. Beberapa catatan transaksi mungkin tetap kami simpan bila diperlukan untuk pembukuan.</li>
        <li>Menarik izin atas pemakaian tertentu, misalnya berhenti memakai rekomendasi dengan menghapus preferensi.</li>
      </ul>
      <p>Hak-hak ini mengikuti Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>

      <h2>Keamanan</h2>
      <p>Koneksi ke situs memakai HTTPS, kata sandi disimpan sebagai hash, dan akses administrasi dibatasi menurut peran. Tidak ada sistem yang aman sepenuhnya. Bila kamu menduga akunmu dipakai orang lain, segera ganti kata sandi dan hubungi kami.</p>

      <h2>Perubahan kebijakan</h2>
      <p>Bila kebijakan ini berubah, tanggal pembaruan di atas ikut diganti. Perubahan yang berdampak besar akan kami umumkan di situs.</p>

      <h2>Kontak</h2>
      <ContactLinks />
    </LegalLayout>
  )
}
