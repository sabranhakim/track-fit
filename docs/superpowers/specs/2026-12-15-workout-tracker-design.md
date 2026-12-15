# Desain v1 — Track Fit: Latihan & Progres

- Tanggal: 2026-12-15
- Status: **menunggu persetujuan**
- Versi: 1 (latihan dulu; makan & kalori ditunda)

## Intent & why

Lo mau satu tempat buat nyatet hasil latihan sendiri — pull up, push up, dips, dan variasi gerakan gym lain — berupa **set dan rep**, lalu bisa lihat apakah progres naik dari minggu ke minggu atau bulan ke bulan. Alasannya sederhana: tanpa catatan, progres latihan cuma feeling. App ini dipakai sendiri dulu; kalau hasilnya oke baru kemungkinan di-publish.

Kenapa v1 cuma latihan: lo memilih menyelesaikan ini dulu supaya ada gambaran jelas sebelum nambah modul makan/gizi dan estimasi kalori.

## Goals

- Nyatet sesi latihan: tanggal, gerakan, dan daftar set berisi jumlah rep.
- Bisa bikin dan kelola daftar gerakan sendiri (nama bebas, bukan daftar kaku).
- Lihat progres:
  - total rep per minggu / per bulan,
  - tren per gerakan dari sesi ke sesi,
  - delta rep per gerakan: dua sesi terakhir dari gerakan yang sama,
  - personal record (PR) per gerakan.
- Data tersimpan di browser, bisa dipakai ulang setelah refresh.
- Tampilan enak dipakai di HP (tempat lo latihan).

## Non-goals (sengaja tidak di v1)

- Login, akun, multi-user, sinkronisasi antar perangkat.
- Estimasi kalori keluar.
- Tracking makan / gizi masuk.
- Berat badan, durasi latihan, berat beban (field-nya disiapkan, tapi tidak dipakai di UI — lihat bagian Data).
- Notifikasi/pengingat, social, leaderboard, ekspor ke format selain JSON.

## Anti-goals (yang bikin app ini gagal walau jalan)

- Ribet input: kalau nyatet satu sesi butuh lebih dari beberapa ketukan, lo nggak akan pakai.
- Grafik tanpa konteks: angka total rep yang nggak bisa di-drill ke gerakan tertentu.
- Mengira estimasi sebagai pengukuran (ini baru relevan di fase kalori, tapi prinsipnya ditanam sekarang).

## Constraints

- Belum ada codebase; folder proyek kosong.
- Satu orang pakai, perangkat sendiri.
- Tidak ada backend / server database di v1.
- Harus bisa dibuka dari browser HP.

## Approaches

| Jalur | Kekurangan | Kebaikan |
|---|---|---|
| **A. Web app responsif** (React + TypeScript + Vite, data di `localStorage`) | Data melekat di satu browser/perangkat, belum sync | Tanpa install, dibuka di HP, gampang di-host kalau nanti publish |
| **B. Mobile native** (Flutter / React Native) | Berat dibangun, butuh emulator & tooling, nanti urus toko aplikasi | Paling enak di gym, bisa notifikasi & offline |
| **C. Aplikasi lokal** (Electron / satu file HTML) | Ribet dipakai di gym, susah dibagikan | Paling cepat jadi |

**Yang dipilih: A**, persetujuan lo di obrolan. Alasan: menutup dua kebutuhan sekaligus — dipakai di gym lewat HP tanpa install, dan siap di-host kalau nanti mau publish. Trade-off (data belum sync) diterima untuk v1 dan dicatat di sini supaya jadi keputusan sadar, bukan kejutan.

## Keputusan desain (pilihanku, bukan kesepakatan terpisah)

- **Stack**: TypeScript + React + Vite, tanpa framework backend.
- **Penyimpanan**: `localStorage`, satu key versi (`trackfit.v1`). Semua hitungan (PR, total, delta) dihitung ulang dari data mentah saat render — tidak disimpan sebagai angka final.
- **Struktur UI**: tiga tab — **Latihan** (input & riwayat), **Progres** (grafik & PR), **Gerakan** (kelola nama gerakan).
- **Input set**: tiap set cukup satu angka (rep). Tombol "+ set" untuk nambah baris. Tidak ada field tersembunyi di layar input.
- **Field forward-compatible**: `weightKg` per set dan `durationMin` per sesi **disimpan sebagai optional tapi tidak muncul di UI v1**. Tujuannya menghindari migrasi data kalau nanti fase kalori butuh keduanya. Ini lah satu-satunya "lebihan" yang disengaja.
- **Export JSON**: satu tombol "Unduh data" di pengaturan sederhana, sebagai asuransi terhadap hilangnya `localStorage`.
- **Heatmap kalender** tidak masuk v1; kandidat setelah grafik jalan.

## Data

```ts
type Exercise = {
  id: string;
  name: string;          // bebas, buatan pengguna
  createdAt: string;     // ISO
};

type WorkoutSet = {
  id: string;
  sessionId: string;
  exerciseId: string;
  index: number;         // urutan set, mulai 1
  reps: number;
  weightKg?: number;     // disiapkan, belum dipakai di UI
};

type WorkoutSession = {
  id: string;
  date: string;          // YYYY-MM-DD
  durationMin?: number;  // disiapkan, belum dipakai di UI
  note?: string;
  createdAt: string;     // ISO
};

type Store = {
  version: 1;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  sets: WorkoutSet[];
};
```

Satu sesi bisa berisi beberapa gerakan; satu gerakan bisa punya banyak set. Set menyimpan `sessionId` + `exerciseId` supaya bisa dikelompokkan dua arah.

## Turunan (dihitung, bukan disimpan)

- `totalReps(session)` = jumlah `reps` dari semua set dalam sesi.
- `perExerciseTotal(session, exerciseId)` = jumlah reps set gerakan itu dalam sesi.
- `weekly/monthly total` = akumulasi rep per periode; ditampilkan sebagai batang/garis.
- `PR max reps/set` = `max(reps)` sepanjang waktu per gerakan.
- `PR total/sesi` = `max(perExerciseTotal)` sepanjang waktu per gerakan.
- `delta` = total reps gerakan pada sesi terakhir **dikurangi** sesi sebelumnya dari gerakan yang sama (ditampilkan `+N` / `−N`). Urutan sesi: `date`, lalu `createdAt`. "Terakhir" berarti sesi terbaru menurut urutan itu — bukan sekadar sesi yang dibuat hari ini.

## Alur utama

1. Buka tab **Latihan** → tekan "Mulai sesi" (tanggal hari ini, bisa diubah ke tanggal lain).
2. Pilih gerakan (existing atau buat baru lewat tab **Gerakan**). Isi baris set: `10`, tekan "+ set" → `8`, `7`.
3. Tekan "+ gerakan" untuk menambah gerakan lain dalam sesi yang sama (misal pull up + dips).
4. Simpan. Sesi masuk riwayat; tab **Progres** langsung berubah.
5. Di tab **Progres**: pilih **Minggu** / **Bulan** untuk grafik total rep, lihat daftar PR, dan kartu delta per gerakan. Pilih satu gerakan untuk melihat trennya sendiri.

## Responsibilitas & tampilan

- Mobile-first: satu kolom, tombol besar, angka input pakai `inputmode="numeric"`.
- Tabel set di layar kecil: kolom `#`, `Rep`, tombol hapus.
- Grafik: SVG/react chart sederhana; cukup satu seri utama + tooltip. Tidak perlu library berat.
- Tab **Progres** punya dua bagian: grafik agregat + pemilih gerakan yang menampilkan tren per gerakan (tabel sederhana per sesi).

## Keputusan lanjutan (dari builder check; pilihanku)

- **Delta**: dua sesi terakhir dari gerakan yang sama, diurutkan `date` lalu `createdAt`. Bukan "sesi terakhir vs sesi hari ini" — kalau hari ini belum latihan, delta tetap dihitung dari dua sesi terakhir.
- **Satu sesi bisa beberapa gerakan**: sesuai data model. Alur input ditambah tombol "+ gerakan" supaya bisa nyatet pull up + dips dalam satu kunjungan gym.
- **Drill-down per gerakan masuk v1**: tab Progres punya pemilih gerakan + tabel tren per sesi, bukan cuma grafik agregat. Ini sudah diminta di goals dan anti-goals; spesifikasi "satu seri utama" hanya untuk grafik agregatnya.
- **Tanggal sesi bisa diubah** (bisa catat latihan kemarin). Urutan "terakhir" memakai `date`, lalu `createdAt` sebagai pemecah ikatan. "Hari ini" memakai tanggal lokal perangkat.
- **CRUD**: gerakan boleh diganti nama; menghapus gerakan yang sudah punya set **ditolak** dengan pesan (riwayat tidak boleh hilang). Sesi boleh dihapus dengan konfirmasi (set ikut terhapus) dan boleh diedit setelah disimpan.

## Yang diserahkan ke builder (implementer)

- Pilihan library chart (atau SVG manual) — sesuai kemudahan, hasil tetap harus ringan.
- Detail styling, warna, dan tipografi.
- Format tanggal lokal (Indonesia / `id-ID`).
- Validasi input: rep harus bilangan bulat positif; sesi kosong tidak bisa disimpan.
- Perilaku saat `localStorage` penuh atau gagal dibaca (tampilkan pesan, jangan diam).

## Rencana pengujian (garis besar)

- Simpan sesi → refresh → data masih ada.
- Tambah 2 sesi gerakan yang sama → delta & PR sesuai hitungan manual.
- Ganti rentang Minggu/Bulan → grafik berubah sesuai periode.
- Input rep `0` / huruf → ditolak.
- Hapus satu set → total & PR terupdate.
- Simpan sesi berisi dua gerakan → riwayat menampilkan keduanya, total rep per gerakan benar.
- Hapus gerakan yang masih punya set → ditolak, riwayat tetap utuh.
- Sesi di-backdate → urutan delta mengikuti tanggal, bukan waktu input.

## Status persetujuan

Design ini belum disetujui. Setelah disetujui, langkah berikutnya: `superpowers:writing-plans`.
