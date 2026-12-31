# KursusKu Microservices

KursusKu adalah sistem kursus dan bimbingan belajar. Peserta memilih kursus,
mendaftar, lalu melihat informasi kelas. Sistem terdiri dari tiga microservice
dan satu API Gateway:

```text
Client
  |
  v
API Gateway :3000
  |-- service-kursus      :3001 --\
  |-- service-peserta     :3002 ---+--> MariaDB :3311
  `-- service-pendaftaran :3003 --/      (3 databases terpisah)
           |                    |
           `---- reserve/release kursi ----> service-kursus
```

Ketiga database terpisah (`kursusku_kursus`, `kursusku_peserta`, dan
`kursusku_pendaftaran`) berada di server MariaDB port `3311`. Service
pendaftaran menyimpan ID peserta dan kursus, bukan membaca tabel milik service
lain.

## Fitur dan endpoint

- REST API tersedia dalam versi `/v1` dan `/v2`.
- GraphQL kursus tersedia melalui `POST /graphql` di API Gateway.
- Login dan registrasi peserta menghasilkan JWT. Endpoint privat menerima
  `Authorization: Bearer <token>`.
- Role yang digunakan adalah `PESERTA` dan `ADMIN`. Peserta hanya dapat melihat
  profil dan pendaftarannya sendiri; perubahan data kursus dibatasi untuk admin.
  Registrasi publik selalu menghasilkan role `PESERTA`; jangan menerima role
  dari payload pengguna. Bootstrap role `ADMIN` melalui provisioning database.
- Endpoint internal reserve/release hanya memerlukan `x-service-key` dari
  `service-pendaftaran`; endpoint ini tidak memakai JWT pengguna.
- `GET /v1/pendaftaran/:id/lengkap` (juga tersedia di `/v2`) menggabungkan
  data pendaftaran beserta `jadwalKelas`, kursus beserta `materi` dan `kuota`,
  serta data peserta dari tiga service.
- REST dan GraphQL menyediakan `materi`; nilainya dipetakan dari kolom
  `silabus` yang sudah tersimpan agar data lama tetap kompatibel.

Contoh endpoint REST:

| Endpoint | Kegunaan |
| --- | --- |
| `POST /v1/auth/register` | Membuat akun peserta |
| `POST /v1/auth/login` | Login dan memperoleh JWT |
| `GET /v1/kursus` | Daftar kursus, materi, dan kuota |
| `GET /v1/peserta/me` | Profil peserta yang sedang login |
| `POST /v1/pendaftaran` | Mendaftar ke kursus |
| `GET /v1/pendaftaran/:id/lengkap` | Detail gabungan pendaftaran, kursus, dan peserta |

Contoh query GraphQL:

```graphql
query {
  kursus {
    id
    kode
    judul
    jadwal
    materi
    kuota
  }
}
```

## Menjalankan secara lokal

1. Nyalakan MariaDB. Compose membuat satu server pada port `3311` dan
   menyiapkan tiga database terpisah:

   ```bash
   docker compose up -d db
   ```

   Jika MariaDB lain sudah menggunakan port `3311`, gunakan server tersebut
   dan jangan menyalakan container kedua pada port yang sama.

2. Pastikan `.env` tiap service memakai `DATABASE_URL` dengan database yang
   sesuai, port MariaDB `3311`, `PORT` service masing-masing (`3001`, `3002`,
   `3003`), dan `JWT_SECRET` yang sama. `service-kursus` dan
   `service-pendaftaran` harus memakai `SERVICE_API_KEY` yang sama.

3. Dari setiap direktori service, siapkan schema tanpa migration:

   ```powershell
   npm exec -- prisma db push
   npm exec -- prisma generate
   ```

   Jalankan seed peserta sekali atau berulang dengan aman:

   ```powershell
   cd service-peserta
   $env:SEED_PESERTA_PASSWORD = 'set-password-lokal-minimal-8-karakter'
   npm run db:seed:participant
   ```

   Seed membuat peserta `id=1` hanya jika belum ada dan tidak menimpa akun
   yang sudah ada.

4. Build setiap direktori service, lalu jalankan `node --env-file=.env
   .\dist\main.js` pada terminal terpisah. API Gateway tidak memerlukan `.env`:

   ```powershell
   cd service-kursus
   npm run build
   node --env-file=.env .\dist\main.js
   ```

   Ulangi di `service-peserta` dan `service-pendaftaran`. Untuk gateway:

   ```powershell
   cd api-gateway
   npm run build
   node .\dist\main.js
   ```

## Validasi

Jalankan unit test dan build dari direktori terkait:

```bash
npm test
npm run build
```
