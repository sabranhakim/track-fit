# Ide sementara — Track Fit

> Catatan kerja, belum fix. Bukan spesifikasi final. Bisa diubah kapan saja.

## Yang lo mau (dari obrolan)

- App dipakai **sendiri dulu**. Kalau hasilnya oke, baru kemungkinan di-publish.
- Track **hasil latihan apa pun**: pull up, push up, dips, variasi gerakan gym lain.
- Yang dicatat tiap gerakan: **berapa set, berapa rep per set**. Contoh: pull up 3 set → 10, 8, 7.
- Mau ada **trafik/progres latihan**, dilihat per **minggu** atau per **bulan**.
- Mau ada **perkiraan kalori yang keluar** dari hasil latihan.
- **Nanti** juga mau track **makan / gizi yang masuk**.

## Usulan aku (bukan keputusan lo — masih bisa di-tolak)

Hal yang menurutku menarik dan masuk akal kalau dibangun bertahap:

1. **Personal record (PR)** per gerakan — reps tertinggi dalam satu set, atau total reps terbanyak dalam satu sesi. Ini bikin progres kerasa tanpa harus baca grafik.
2. **Perbandingan sesi terakhir vs hari ini** — misal "pull up: kemarin 10-8-7, hari ini 11-8-7 (+1 rep)". Ini yang paling sering bikin orang betah catat.
3. **Heatmap kalender** (mirip kontribusi GitHub) — lihat hari mana saja lo latihan. Buat ngejaga konsistensi, lebih memotivasi dari angka.
4. **Catat berat badan** — penting dua arah: progres gerakan bodyweight (pull up naik kalau berat turun) **dan** jadi input hitung kalori.
5. **Durasi latihan** — input untuk estimasi kalori (MET × berat badan × durasi). Tanpa ini angkanya ngarang.
6. **Target bulanan** — misal "20 pull up akhir bulan", dengan progress bar. Bikin grafik punya tujuan.
7. **Nanti, di bagian makan**: bukan cuma kalori, tapi **makro** (protein, karbo, lemak). Buat orang gym, protein biasanya yang paling penting dipantau.

## Catatan jujur soal kalori

Angka kalori yang keluar dari latihan itu **estimasi kasar**, bukan pengukuran. Rumusnya pakai MET:

```
kalori ≈ MET × berat badan (kg) × durasi (jam)
```

Jadi akurasinya sangat bergantung pada berat badan dan durasi yang lo input. Aku akan label hasilnya sebagai "perkiraan", bukan angka pasti. Jangan dipakai buat hitung defisit yang presisi.

## Urutan usulan (belum disetujui)

1. **Tracking latihan** — inti, paling sering dipakai.
2. **Grafik mingguan/bulanan + PR** — baru berarti kalau ada data dari (1).
3. **Estimasi kalori keluar** — butuh berat badan + durasi dari (1).
4. **Tracking makan / gizi** — modul terpisah, paling besar, masuk setelah yang lain jalan.

Alasan urutannya: tiap tahap butuh data dari tahap sebelumnya. Makan ditaruh terakhir karena dia modul baru, bukan turunan dari tracking latihan.

## Keputusan arsitektur sementara (pilihanku, bukan kesepakatan)

- **Single-user dulu**, tanpa login/akun.
- Data tiap catatan tetap punya identitas(user) secara logis, supaya kalau nanti di-publish tinggal tambah lapisan user — tanpa rombak model data.
- Math: simpan data mentah (set, rep, durasi, berat badan), hitung turunan (PR, volume, kalori) di tampilan. Jangan simpan angka hitungan sebagai data utama.
