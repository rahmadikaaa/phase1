# ITSMOps SDD v1.1: Laporan Penggunaan Skill, Temuan, Perubahan, dan Keputusan Terbuka

Draft. Menunggu review Admin. Laporan ini tidak mengambil keputusan dan bukan persetujuan.

**Artefak:** `docs/SDD_v1.1.md` (draft baru). `docs/SDD.md` v1.0 tidak diubah. SHA-256 v1.0 setelah pekerjaan: `7DC5ED53E404410146CCD92962678A422FEE1A9A2F2C8DD2CC6645B122E589C2`, sama dengan hash di audit Revision 2.

**Tidak dilakukan:** kode, database, API, migrasi, `GLOSSARY.md`, ADR, perubahan agent configuration, perubahan dokumen Knowledge, workflow atau sub-agent. Workspace bukan repository git, jadi tidak ada `git diff`. Bukti tidak berubahnya v1.0 hanya hash di atas.

## 1. Skill yang benar-benar digunakan

Slash command tidak tersedia di sesi ini. Semua skill dimuat dengan tool pemuat skill Kiro, lalu instruksinya diterapkan. Skill yang hanya dibaca ditandai.

| Skill | Status | Apa yang dikerjakan | Yang tidak dikerjakan |
|---|---|---|---|
| `grill-with-docs` | Digunakan sebagai kerangka | Skill ini hanya mengarahkan ke `grilling` dan `domain-modeling`. Dua skill itu dimuat dan dijalankan | Tidak membuat `GLOSSARY.md` atau ADR "sambil jalan" seperti desain aslinya. Dilarang oleh batasan Anda |
| `grilling` | **Sebagian** | Tantangan terhadap asumsi, KPI, business rules, populasi, dan open decisions. Setiap titik keputusan ditulis sebagai pertanyaan dengan masalah, dampak, opsi (SDD §13) | Tidak ada ronde tanya-jawab interaktif. Anda meminta satu kali output dan STOP. Tidak ada jawaban rekomendasi yang diberikan (instruksi Anda). Syarat selesai skill ("frontier kosong, Admin konfirmasi") **tidak terpenuhi**. Tidak ada sub-agent |
| `domain-modeling` | **Sebagian** | Penajaman istilah (SDD §2.1), skenario tepi S1 sampai S10 (§2.9), uji tiga syarat untuk kandidat ADR (lihat 4.3 di bawah) | Tidak menulis `GLOSSARY.md` atau ADR. Tidak ada lintas-cek ke kode karena kode tidak ada |
| `show-me` | Digunakan | 13 diagram Mermaid dan satu pohon modul | Tidak membuat file HTML. Diagram belum dirender atau divalidasi dengan tool Mermaid. Sintaks diperiksa manual saja |
| `caveman` | **Sebagian** | Dipakai untuk balasan chat. Untuk dokumen, aturan skill sendiri menyatakan teks yang disimpan di luar chat memakai prosa biasa. Maka dokumen memakai kalimat pendek, satu istilah per konsep, tanpa gaya fragmen | Bahasa dokumen tidak dipadatkan jadi fragmen. Detail teknis dipertahankan |
| `ponytail` | Digunakan | Batas desain: modular monolith, tanpa broker, cache, workflow engine, role tambahan, AI (SDD §3.3). Rumus KPI hanya di satu modul. Tidak ada kode | Tidak ada uji, karena tidak ada logika baru yang ditulis |

## 2. Bagian SDD yang dibangun ulang

| Bagian v1.1 | Status |
|---|---|
| §2 Domain Model (terminology, tiga lapisan, entity, ERD, cardinality, lifecycle, provenance, null, skenario) | Baru. Menggantikan Database Design v1.0 |
| §4 Import, validasi, identitas, anomali, rollback | Baru. Menggantikan satu endpoint import |
| §5 KPI (populasi, register K-01 sampai K-11, aturan pencampuran) | Dibangun ulang dari v1.0 §3.1 dan §5 |
| §6 Workload dan savings | Dibangun ulang dari v1.0 §3.6 |
| §8 Monitoring, snapshot, laporan, audit | Dibangun ulang dari v1.0 §3.7, §8 |
| §9 API | Diperluas, ditandai provisional |
| §13 Open Decisions | Dibangun ulang: D-01 sampai D-21 dengan masalah, dampak, opsi. Plus N-01 sampai N-03 |
| §14 Unverifiable Register | Baru |
| §1, §3, §7, §10, §11, §12, §15 | Dipertahankan dengan penyesuaian kecil |

## 3. Perubahan utama v1.0 ke v1.1

1. **Tiga lapisan data.** Source dan lineage (append-only), Assessment Baseline (immutable), Operational Tracking (mutable, diaudit). v1.0 hanya menyebut "pisahkan".
2. **Entity lineage ditambah.** `import_batches`, `source_rows`, `validation_findings` (Audit F-19).
3. **Tiga dimensi benar-benar terpisah.** Build, Sharing, Adoption: tiga field, tiga history. Adoption hanya berlaku saat Build = Done.
4. **Register KPI.** Tiap KPI punya populasi, numerator, denominator, exclusion, periode, jenis. Definisi tidak diubah.
5. **Provenance nilai.** SOURCE, ESTIMATE, ADMIN_ENTERED, VALIDATED_ACTUAL. Unknown workload bukan nol. 777/0 hanya berlaku di tabel placeholder per field.
6. **Import staged.** Upload, validasi, konfirmasi, rollback. `activity_id` internal. CONCAT duplikat menjadi Activity terpisah.
7. **Snapshot menyimpan nilai KPI**, bukan baris history (memperbaiki relasi ERD v1.0, Audit F-22). Tabel ilustratif v1.0 §8.3 tidak dikutip.
8. **Penamaan "Stage".** Menggantikan "Phase" agar tidak bentrok dengan fase harness (Audit F-32).
9. **Batas desain MVP** ditulis eksplisit (SDD §3.3).

## 4. Temuan baru dari proses ini

### 4.1 Temuan yang saya hitung dari dokumen

| # | Temuan | Dasar | Status |
|---|---|---|---|
| T-1 | Semua baris non-Done bernilai Not Yet Triggered di sumber: 2.631 − 210 = 2.421 = 3.088 − 667. Maka "Not Yet Triggered" untuk non-Done bukan status adoption. Ini memperkuat D-01 dan memunculkan nilai tracking "Not Applicable" (Assumption) | Hitungan dari Knowledge §4 | Verified (aritmetika dokumen) |
| T-2 | Laporan weekly meminta daftar aktivitas lampau, tetapi snapshot agregat tidak bisa memberi daftar itu | SDD v1.0 §3.7, §8 | Verified (teks). Menjadi N-02 |
| T-3 | v1.0 mengisyaratkan status "In Progress" untuk build (skenario audit S1), tetapi sumber hanya punya Done/Takeout/Confirmed Takeout/Decom/kosong | Knowledge §4.1 | Verified (teks). Menjadi N-01 |
| T-4 | Savings 33.683 adalah run-rate bulanan. Pertanyaan "hemat bulan ini" (Knowledge §7) butuh tanggal go-live yang tidak ada (Target Deployment kosong) | Knowledge §2.4, §3.3, §7 | Partially Verified. Menjadi N-03 |
| T-5 | Diagram 5.1 mengasumsikan 667 Done ⊂ 813 candidates. Knowledge tidak menyatakannya | Audit R21 | UNVERIFIABLE (U-11) |
| T-6 | Lima item perlu ditandai sebagai dibawa dari audit, bukan temuan baru: 29 NYT tanpa alasan, 12 FMC/Mobile tanpa label, selisih 10 menit, 8 Done tanpa target bulan, 51 baris Assessment | Audit R14, R15, R17; Knowledge §4.1 | Dibawa ke SDD §4.4 |

### 4.2 Hal yang sengaja tidak diputuskan

- Definisi K-03 (82,0%) tetap seperti v1.0 dan Knowledge. Ini bukan memilih opsi D-02A. Ini mempertahankan definisi resmi sampai Admin memutuskan (aturan change control).
- Desain model tetap netral terhadap D-07 (nilai saat ini), D-09 (re-import), D-17 (cardinality automation). Cardinality di ERD ditandai provisional.
- Provider autentikasi dan hosting tidak dipilih (D-18).

### 4.3 Kandidat ADR (uji tiga syarat, tidak dibuat)

| Kandidat | Sulit dibalik | Mengejutkan tanpa konteks | Trade-off nyata | Keputusan terkait |
|---|---|---|---|---|
| Matching dan re-import | Ya | Ya | Ya | D-09 |
| Model baseline vs tracking, nilai saat ini | Ya | Ya | Ya | D-07 |
| Jalur kelengkapan baris baseline | Ya | Ya | Ya | D-06 |
| Populasi build progress resmi | Ya | Ya | Ya | D-02 |
| Populasi savings | Mungkin | Ya | Ya | D-04 |
| Autentikasi dan hosting | Ya | Ya | Ya | D-18 |
| Aturan snapshot | Ya setelah ditetapkan | Ya | Ya | D-16 |
| Tiga lapisan data (tidak OPEN, sudah disyaratkan steering) | Ya | Tidak, sudah terdokumentasi | Rendah | Tidak perlu ADR |

## 5. Open decisions yang membutuhkan approval

Detail masalah, dampak, dan opsi ada di SDD §13. Tidak ada yang dijawab.

**Menghalangi TDD menurut audit (G1 sampai G4):** D-01, D-02, D-03 (G1); D-06, D-07 (G2); D-08 (G3); D-09 (G4).

**Perlu workbook (G5):** D-08, D-17. Plus U-01 sampai U-12.

**Lainnya:** D-04, D-05, D-10, D-11, D-12, D-13, D-14, D-15, D-16, D-18, D-19, D-20, D-21.

**Baru dari v1.1:** N-01 (kosakata Build Status dan membuka kembali Done), N-02 (snapshot per Activity atau agregat), N-03 (savings run-rate vs kumulatif).

## 6. Yang belum bisa diverifikasi

Tanpa `raw_eod.xlsx`, tidak ada angka atau pemetaan yang dibuat (SDD §14):

- U-01 daftar field placeholder dan peta ejaan.
- U-02 identitas baris 5/69/1 dan baris anomali Tools.
- U-03 arti 51 baris `Assessment`.
- U-04 identitas baris 667 sharing dan nilai sharing lain.
- U-05 kardinalitas Job AO2.
- U-06 alasan 29 baris Not Yet Triggered.
- U-07 selisih 10 menit workload.
- U-08 duplikat CONCAT tingkat baris.
- U-09 profil outlier `Workload AO Tertrigger`.
- U-10 12 baris FMC/Mobile tanpa label.
- U-11 asumsi 667 Done ⊂ 813.
- U-12 ketepatan ringkasan Knowledge terhadap workbook.

Angka Source Figures hanya dihitung ulang dari dokumen (SDD Lampiran A), bukan dari workbook.

## 7. Diagram yang dibuat (13 Mermaid + 1 pohon modul)

| # | Diagram | Bagian SDD |
|---|---|---|
| 1 | Product boundary (dalam vs luar sistem) | 1.2 |
| 2 | Tiga lapisan data | 2.2 |
| 3 | Domain ERD | 2.4 |
| 4 | Lifecycle Build | 2.7 |
| 5 | Lifecycle Sharing | 2.7 |
| 6 | Lifecycle Adoption | 2.7 |
| 7 | Lifecycle Issue | 2.7 |
| 8 | Arsitektur modular monolith | 3.1 |
| 9 | Sequence import (staged, confirm, rollback) | 4.1 |
| 10 | Status Import Batch | 4.2 |
| 11 | Funnel populasi KPI | 5.1 |
| 12 | Estimasi vs actual | 6.2 |
| 13 | Alur monitoring dan snapshot | 8.1 |
| – | Pohon batas modul | 3.2 |

Belum dirender. Perlu dicek di viewer Mermaid.

## 8. Risiko dan batas

- Klasifikasi blocking vs warning import (SDD 4.3) adalah usulan desain, belum diverifikasi terhadap data.
- Opsi pada D-12, D-15, D-16, D-18, D-21 saya susun sendiri karena audit tidak memberi opsi eksplisit. Silakan ubah. Opsi tidak mencerminkan preferensi.
- Nomor bagian rujukan Knowledge (§) dipakai, bukan nomor baris. Nomor baris audit tidak cocok dengan berkas Knowledge saat ini.
- Dokumen ditulis dalam bahasa Indonesia dengan istilah teknis Inggris, mengikuti v1.0.
- Kesiapan TDD menurut audit tetap NOT READY. v1.1 tidak mengubah penilaian itu.

**STOP.** Menunggu review dan approval Anda. TDD tidak dimulai.
