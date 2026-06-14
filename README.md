# Virexa Marketplace CLI

CLI dan helper Node.js untuk berinteraksi dengan Virexa Store — marketplace API.

Fitur utama:
- Ambil daftar produk dan detail produk
- Buat pesanan, cek status pesanan
- Cek stok produk / varian
- Submit bukti pembayaran untuk verifikasi
- Tools bantu: daftar ID produk/varian, cek rate limit

Instalasi

1. Pasang Node.js (>=18)
2. Simpan kredensial di file `.env` pada root:

```
VIREXA_API_KEY=vx_live_xxx
VIREXA_SECRET_KEY=raw-secret
VIREXA_BASE_URL=https://store.virexaseeks.my.id/api/marketplace
```

Contoh penggunaan

- Tampilkan produk (halaman 1):

```
node getproducts.js
```

- Buat pesanan:

```
node orders.js create <product_id> <quantity> <payment_method_id> [variant_id] [notes]
```

- Cek status pesanan:

```
node orders.js status <order_id>
```

- Cek stok:

```
node stock.js <product_id> [variant_id]
```

- Submit bukti pembayaran:

```
node payment.js verify <order_id> <payment_proof_url>
```

- Daftar semua product/variant IDs:

```
node list_ids.js
```

- Cek rate limit dan penggunaan hari ini:

```
node check_rate.js
```

Lisensi

MIT
