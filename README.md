# Sari Segar

Website mobile-first untuk toko cold-pressed juice dengan arah visual editorial citrus-plum, fotografi jus, katalog dan detail nutrisi, stok demo, paket cleanse, keranjang, kupon, checkout empat tahap, jadwal pengiriman, struk cetak, pelacakan, dark mode, dan animasi GSAP/ScrollTrigger.

Foto produk dan hero disimpan lokal di `assets/` agar tetap tampil tanpa meminta gambar dari server eksternal saat situs dibuka. Foto bersumber dari Unsplash; periksa ulang lisensi dan ketentuan penggunaan foto sebelum situs dipublikasikan.

## Menjalankan

Buka `index.html` atau jalankan server statis:

```sh
python3 -m http.server 8000
```

## Sebelum dipublikasikan

- Isi `WHATSAPP_BUSINESS_NUMBER` di `app.js` dengan nomor bisnis format internasional tanpa tanda `+`. Tombol WhatsApp sengaja meminta konfigurasi jika nomor belum diisi.
- Ganti contoh testimoni, harga, komposisi/nilai gizi, stok, area, alamat outlet, jam operasional, dan tautan sosial dengan data bisnis yang benar.
- Checkout, status stok, lokasi, dan countdown saat ini adalah demo sisi browser. Pembayaran, geofencing presisi, sinkronisasi antarperangkat, dan status kurir memerlukan backend/API dan integrasi penyedia terkait.

Keranjang, draft checkout, preferensi tema, permintaan pengingat, stok demo, dan pesanan disimpan di `localStorage`. Data bertahan setelah refresh dan tersinkron antar-tab pada browser/origin yang sama, tetapi bukan database pelanggan bersama.