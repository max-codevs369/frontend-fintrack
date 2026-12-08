# FinTrack Money (frontend)

Tampilan web FinTrack Money, aplikasi pencatatan keuangan pribadi. Bisa dipasang di HP sebagai aplikasi dan menerima notifikasi push.

**Coba langsung:** https://fintrack-money.netlify.app

Dibangun dengan React 19, Vite, dan Tailwind CSS 4. Data diambil dari [FinTrack API](https://github.com/max-codevs369/api-fintrack). Kode lengkap kedua bagian ada di repo [Fintrack](https://github.com/max-codevs369/Fintrack).

## Menjalankan di laptop

```bash
npm install
npm run dev
```

Alamat API diatur lewat `VITE_API_URL` (bawaan: https://fintrack-api.mibersduoanam.my.id). Netlify membangun repo ini dengan `npm run build` dan menerbitkan folder `dist`.

## Lisensi

Kode ini dirilis dengan [Lisensi MIT](LICENSE). Kamu bebas memakai, mengubah, dan membagikannya, asal pemberitahuan hak cipta di file `LICENSE` tetap disertakan.
