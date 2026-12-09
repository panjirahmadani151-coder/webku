# Sari Segar

Website toko jus responsif dengan katalog produk, keranjang, checkout, struk yang dapat dicetak, dan riwayat pembelian.

## Menjalankan

Buka `index.html` di browser atau jalankan server statis dari folder proyek, misalnya `python3 -m http.server 8000`.

Pesanan disimpan di `localStorage` browser sehingga tetap tersedia setelah halaman dimuat ulang dan tersinkron antar-tab pada browser yang sama. Data ini tidak dibagikan antarperangkat atau browser; untuk itu dibutuhkan backend/database. Animasi memakai GSAP dan ScrollTrigger dari CDN.