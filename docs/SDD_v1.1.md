# Software Design Document (SDD)

## ITSMOps Improvement Tracker

**Version:** 1.1 (DRAFT, menunggu review Admin)\
**Tanggal draft:** mengikuti audit Revision 2 (2026-12-04). Sesuaikan saat disetujui.\
**Status:** Draft penyusunan ulang dari SDD v1.0. Belum disetujui. Bukan dasar implementasi.\
**Menggantikan:** tidak ada. `docs/SDD.md` (v1.0) tidak diubah dan tetap menjadi baseline resmi sampai Admin menyetujui v1.1.

------------------------------------------------------------------------

## 0. Cara membaca dokumen ini

### 0.1 Label yang dipakai

| Label | Arti |
|---|---|
| **OPEN DECISION** `D-xx` / `N-xx` | Keputusan belum disetujui Admin. Dokumen ini tidak memilih opsi. Daftar lengkap ada di bagian 13. |
| **UNVERIFIABLE** `U-xx` | Perlu `raw_eod.xlsx` atau jawaban Admin. Belum tersedia, jadi tidak ada angka atau pemetaan yang dibuat. Daftar ada di bagian 14. |
| **Source Figure** | Angka dari snapshot `raw_eod` 4 Desember 2026 (dokumen Knowledge). Bukan data live. |
| **Assumption** | Pembacaan penulis yang tidak dinyatakan sumber. Harus dikonfirmasi. |
| **Provisional** | Desain sementara. Bisa berubah setelah keputusan terkait dijawab. |

Referensi `D-01` sampai `D-21` sama dengan audit `docs/reviews/ITSMOps_SDD_v1.0_Reduced_Audit.md` bagian 8. Keputusan baru dari penyusunan ulang ini diberi awalan `N-` (N-01 sampai N-03) agar tidak bercampur dengan D-01 sampai D-21.

Rujukan sumber memakai nomor bagian, contoh "Knowledge §4.1", "Audit F-02", "SDD v1.0 §5.2".

### 0.2 Aturan penulisan

Satu istilah untuk satu konsep (bagian 2.1). Kalimat pendek. Angka selalu disertai populasi dan jenisnya (source, estimate, admin-entered, validated actual).

### 0.3 Ringkasan perubahan v1.0 ke v1.1

| Area | v1.0 | v1.1 |
|---|---|---|
| Domain model | Daftar entity dan ERD logical | Terminology, tiga lapisan data, entity, cardinality, lifecycle, provenance nilai (bagian 2) |
| Baseline vs tracking | Prinsip saja | Tiga lapisan terpisah: source, baseline immutable, tracking mutable. Keputusan "current value" tetap OPEN (D-07) |
| Tiga dimensi | "Sharing" dan "Deployment" campur | Build, Sharing/Deployment, Adoption adalah tiga field dan tiga history terpisah. Adoption hanya berlaku saat Build = Done |
| KPI | Tabel KPI tanpa populasi | Register KPI dengan populasi, numerator, denominator, exclusion, periode, jenis (bagian 5) |
| Import | Satu endpoint `POST /imports` | Alur staged: upload, validasi, konfirmasi, rollback. Identitas `activity_id`. Duplikat dan re-import (bagian 4) |
| Workload | Rumus dan label estimasi | Provenance per nilai, status unknown, estimasi vs actual terpisah (bagian 6) |
| Monitoring | Snapshot weekly/monthly | Aturan snapshot, isi laporan, audit trail, titik OPEN (bagian 8) |
| Lineage | Tidak ada | Entity import batch dan source row (bagian 2.5, 4) |
| Open decisions | 7 item | D-01 sampai D-21 plus N-01 sampai N-03, dengan masalah, dampak, opsi (bagian 13) |
| Penamaan tahap | "Phase 1 sampai 6" | "Stage 1 sampai 6" agar tidak bentrok dengan fase harness (Audit F-32) |
| Diagram | 3 diagram Mermaid | 13 diagram Mermaid (daftar di laporan review). Belum dirender atau divalidasi dengan tool Mermaid |

Yang **tidak** berubah: tujuan produk, stack, prefix API `/api/v1`, definisi rumus KPI, kategori, angka Source Figures. Definisi KPI dipertahankan seperti v1.0 dan tidak diubah tanpa ADR dan persetujuan Admin.

------------------------------------------------------------------------

## 1. Introduction

### 1.1 Purpose

ITSMOps Improvement Tracker adalah aplikasi internal untuk **memantau** improvement aktivitas operasional IT yang sudah di-assess. Aplikasi menyediakan satu tempat untuk:

- memantau status build automation;
- memantau sharing/deployment;
- memantau adoption (apakah automation benar-benar ter-trigger);
- mengelola kendala dan tindak lanjut;
- mengukur dampak workload, dengan membedakan estimasi dari actual;
- menghasilkan laporan weekly dan monthly dari snapshot historis.

### 1.2 Product boundary

Sistem ini adalah **monitoring tracker**. Sistem ini bukan platform assessment dan bukan platform eksekusi automation.

```mermaid
flowchart LR
    subgraph IN["Di dalam sistem MVP"]
        A["Import raw_eod"] --> B["Baseline immutable"]
        B --> C["Tracking oleh Admin"]
        C --> D["KPI, snapshot, laporan"]
    end
    subgraph OUT["Di luar sistem MVP"]
        E["Mengulang assessment 3.088 aktivitas"]
        F["Mengubah keputusan final assessment"]
        G["Membangun atau menjalankan automation"]
        H["Mengakses AION, Shell Script, Grafana, BMC"]
        I["Sinkronisasi otomatis Confluence"]
    end
    PIC["PIC dan tim"] -. "update di luar aplikasi" .-> C
```

### 1.3 Scope MVP

In scope: import dan validasi; dashboard; activity tracking; automation tracking; adoption monitoring; issue dan follow-up; workload analytics; snapshot immutable; laporan weekly/monthly; export; audit trail.

Out of scope: lihat diagram di 1.2. Integrasi eksternal dapat dipertimbangkan setelah MVP.

Model operasi: **Admin adalah satu-satunya pengelola data operasional.** PIC dan tim memberi update lewat koordinasi yang ada. Login PIC dan approval multi-pihak tidak ada di MVP.

### 1.4 Source Figures (snapshot 4 Desember 2026)

Angka berikut berasal dari dokumen Knowledge. Angka ini referensi rekonsiliasi, bukan data live. Status verifikasi: dihitung ulang dari dokumen saja. Belum dicek ke workbook.

| Indikator | Nilai | Sumber | Catatan |
|---|---|---|---|
| Total aktivitas (baris) | 3.088 | Knowledge §1 | 1 baris = 1 aktivitas |
| Kolom sumber | 68 | Knowledge header | |
| Aplikasi | 114 | Knowledge §1 | |
| SOP unik | 1.423 | Knowledge §1 | |
| Workload manual baseline | 207.636 menit/bulan (sekitar 3.461 jam) | Knowledge §1 | Ada di Knowledge saja, tidak ada di SDD v1.0 (Audit R23) |
| Kandidat automation | 813 (Automate 672 + To Be Automated 141) | Knowledge §3.1, §4.1 | |
| Task Status Done | 667 | Knowledge §4 | |
| Adoption pada 667 Done | Fully 434, Partial 23, Not Yet Triggered 210 | Knowledge §4.2 | Hanya untuk 667 Done |
| Sharing Done | 667 | Knowledge §4 | Jumlah sama dengan Done. Identitas per baris UNVERIFIABLE (U-04) |
| Kandidat valid | 738 (813 − 5 − 69 − 1) | Knowledge §4.1 | Aritmetika cocok. Identitas baris 5/69/1 UNVERIFIABLE (U-02) |
| Estimated savings | 33.683 menit/bulan (sekitar 561 jam) | Knowledge §3.3 | **Estimasi** (asumsi flat 90%) |

Cek silang yang dapat dihitung dari dokumen: 3.088 − 667 = 2.421, dan Status Triggered "Not Yet Triggered" untuk seluruh baris = 2.631 = 2.421 + 210. Artinya setiap baris non-Done bernilai Not Yet Triggered di sumber. Konsekuensinya ada di bagian 2.8 dan D-01.

------------------------------------------------------------------------

## 2. Domain Model

Bagian ini menggantikan "Database Design" v1.0 sebagai fondasi. Ini model **logical**. ERD fisik dan tipe kolom menjadi pekerjaan TDD.

### 2.1 Terminology

Istilah di bawah ini dipakai konsisten di seluruh dokumen. Ini usulan wording. Status: **OPEN DECISION D-21** (terima, ubah, atau tolak). Tidak ada `GLOSSARY.md` yang dibuat.

| Istilah | Arti | Menggantikan pemakaian ambigu |
|---|---|---|
| **Activity** | Satu baris inventaris: satu aktivitas operasional pada satu aplikasi. 3.088 pada snapshot | "aktivitas", "baris" |
| **Activity ID** | Identifier internal stabil milik sistem. Bukan CONCAT | "Activity ID" v1.0 |
| **Source Row** | Baris mentah apa adanya dari satu import batch | "raw_eod row" |
| **Import Batch** | Satu kali unggah file beserta hasil validasi dan keputusan Admin | "import" |
| **Assessment Baseline** | Hasil assessment yang diimpor dan tidak boleh diubah oleh tracking | "baseline" (arti a) |
| **Baseline Workload** | Workload manual sebelum automation (Durasi × Event Per Month) | "baseline" (arti b) |
| **Source Figures** | Angka referensi snapshot 4 Des 2026 | "baseline" (arti c, d) |
| **Tracking State** | Status operasional yang berubah, dikelola Admin | "tracking" |
| **Build Status** | Apakah automation sudah dibangun. Sumber: `Task Status` | "Task Status", "Done" |
| **Sharing Status** | Apakah automation sudah dibagikan atau di-deploy. Sumber: `Status Sharing` | "Sharing/Deployment" |
| **Adoption Status** | Apakah automation yang sudah dibangun benar-benar ter-trigger. Sumber: `Status Triggered` | "Triggered Status" |
| **Built** | Build Status = Done. Jangan memakai "Done" sendirian di teks KPI | "Done" |
| **Automation Candidate** | Activity dengan kategori final Automate atau To Be Automated (813) | "kandidat" |
| **Valid Automation Candidate** | Candidate setelah exclusion takeout/decom (738). Aturan UNVERIFIABLE | "kandidat valid" |
| **Automation** | Satu automation bernama (kolom `Job AO2`). Beda dari Activity | "Job AO2", "automation" |
| **Estimated Savings** | Hemat workload hasil asumsi pengurangan 90%. Bukan actual | "Savings" |
| **Validated Actual Savings** | Hemat yang punya bukti dan disahkan. Belum ada di MVP kecuali D-13 menyetujui | "actual" |
| **Snapshot** | Foto KPI pada satu titik waktu. Immutable setelah final | "snapshot" |

Pembedaan yang wajib dijaga: Activity (3.088), SOP unik (1.423), Application (114) adalah tiga hal berbeda. Automation dan Activity adalah dua hal berbeda (cardinality OPEN, D-17).

### 2.2 Tiga lapisan data

Ini inti pemisahan baseline dan tracking.

```mermaid
flowchart TB
    X["File raw_eod.xlsx"] --> L1
    subgraph L1["Lapisan 1: Source dan lineage (append-only)"]
        IB["Import Batch"] --> SR["Source Row (68 kolom, nilai mentah)"]
        IB --> VI["Validation Finding"]
    end
    L1 -- "konfirmasi Admin" --> L2
    subgraph L2["Lapisan 2: Assessment Baseline (immutable)"]
        AB["Assessment Baseline (nilai ter-normalisasi + rujukan Source Row)"]
    end
    L2 --> L3
    subgraph L3["Lapisan 3: Operational Tracking (mutable, diaudit)"]
        TS["Tracking State: Build, Sharing, Adoption"]
        SH["Status History"]
        IS["Issue dan Follow-up"]
        AR["Automation Record"]
        AD["Adoption Record"]
    end
    L3 --> M["Monitoring Snapshot (immutable setelah final)"]
    L3 --> AL["Audit Log"]
```

Aturan lapisan:

1. Lapisan 1 hanya ditambah. Tidak ada UPDATE atau DELETE selain rollback batch yang tercatat (bagian 4.5).
2. Lapisan 2 dibuat dari Lapisan 1 saat Admin mengonfirmasi batch. Tracking tidak pernah menulis ke Lapisan 2. Mekanisme penegakan (misalnya hak akses database atau trigger) ditentukan di TDD. Uji otomatis wajib ada.
3. Lapisan 3 menyimpan perubahan Admin. Setiap perubahan menulis Status History dan Audit Log.
4. Nilai mentah sumber selalu dipertahankan, termasuk `777`, `0`, dan variasi ejaan.

### 2.3 Entity

| Entity | Lapisan | Mutable | Tujuan | Rujukan v1.0 |
|---|---|---|---|---|
| `import_batches` | 1 | Hanya status batch | Satu unggahan: file, hash, waktu, aktor, status, hasil rekonsiliasi | Baru (Audit F-19) |
| `source_rows` | 1 | Tidak | Satu baris mentah per batch: nomor baris, seluruh 68 kolom apa adanya | Baru |
| `validation_findings` | 1 | Tidak | Temuan validasi per batch atau baris: kode, severity, field, nilai mentah | Baru |
| `activities` | 2 | Tidak (identitas) | Jangkar identitas: `activity_id`, aplikasi, department, rujukan Source Row pertama | `activities` |
| `assessment_baselines` | 2 | Tidak | Nilai assessment ter-normalisasi dengan rujukan Source Row | `assessment_baselines` |
| `applications`, `departments` | ref | Terbatas | Master. Dibentuk dari data sumber. Ejaan ter-normalisasi, nilai mentah tetap di Source Row | `applications`, `departments` |
| `tracking_states` | 3 | Ya | Satu per Activity. Tiga field status terpisah: build, sharing, adoption | Baru (menyatukan sebagian `automation_records`, `adoption_records`) |
| `status_histories` | 3 | Tidak | Setiap perubahan per dimensi: dari, ke, kapan, siapa, alasan, asal (IMPORT/ADMIN) | `status_histories` |
| `automation_records` | 3 | Ya | Data deskriptif automation: nama (Job AO2), tool, Category Action, Dev, target, repo/doc. Cardinality ke Activity OPEN (D-17) | `automation_records` |
| `adoption_records` | 3 | Ya | Reason, last known activity, catatan bukti. Hanya untuk Activity yang Built | `adoption_records` |
| `issues` | 3 | Ya | Kendala | `issues` |
| `follow_up_actions` | 3 | Ya | Tindak lanjut milik Issue. Apakah follow-up NYT sama dengan Issue: OPEN (D-17) | `follow_up_actions` |
| `pics` | ref | Ya | Master PIC. **Provisional** sampai D-15 dijawab | Disebut v1.0 §13, tidak ada di entity list |
| `monitoring_snapshots` | 3 | Tidak setelah final | Header: tipe (weekly/monthly), periode, waktu cut-off, versi definisi KPI | `monitoring_snapshots` |
| `snapshot_kpi_values` | 3 | Tidak | Nilai KPI per snapshot dengan populasi dan jenis | Baru |
| `snapshot_activity_states` | 3 | Tidak | Keadaan per Activity pada waktu snapshot. **Ada atau tidak: N-02** | Baru, opsional |
| `actual_savings_evidence` | 3 | Ya | Bukti hemat actual. **Hanya jika D-13 menyetujui** | Baru, kondisional |
| `users` | sistem | Ya | Akun. Provider autentikasi OPEN (D-18) | `users` |
| `audit_logs` | sistem | Tidak | Aktor, aksi, entity, waktu, nilai sebelum dan sesudah | `audit_logs` |

Catatan desain (ponytail): `status_histories` dan `audit_logs` mencatat hal mirip. v1.1 mempertahankan keduanya karena laporan weekly membaca history per dimensi, dan audit membaca semua aksi. TDD boleh menyatukannya menjadi satu change log append-only jika uji laporan tetap lulus. Ini keputusan implementasi, bukan perubahan semantik.

### 2.4 Domain ERD (logical, cardinality provisional)

```mermaid
erDiagram
    IMPORT_BATCHES ||--o{ SOURCE_ROWS : contains
    IMPORT_BATCHES ||--o{ VALIDATION_FINDINGS : reports
    SOURCE_ROWS ||--o| ASSESSMENT_BASELINES : "feeds"
    APPLICATIONS ||--o{ ACTIVITIES : contains
    DEPARTMENTS ||--o{ ACTIVITIES : owns
    ACTIVITIES ||--|| ASSESSMENT_BASELINES : "has (1 per batch OPEN D-09)"
    ACTIVITIES ||--|| TRACKING_STATES : "is tracked by"
    TRACKING_STATES ||--o{ STATUS_HISTORIES : "records per dimension"
    ACTIVITIES ||--o{ AUTOMATION_RECORDS : "links (direction OPEN D-17)"
    ACTIVITIES ||--o| ADOPTION_RECORDS : "monitors (Built only)"
    ACTIVITIES ||--o{ ISSUES : has
    ISSUES ||--o{ FOLLOW_UP_ACTIONS : generates
    PICS ||--o{ ISSUES : "assigned (D-15)"
    PICS ||--o{ FOLLOW_UP_ACTIONS : "assigned (D-15)"
    MONITORING_SNAPSHOTS ||--o{ SNAPSHOT_KPI_VALUES : holds
    MONITORING_SNAPSHOTS ||--o{ SNAPSHOT_ACTIVITY_STATES : "holds (N-02)"
    USERS ||--o{ AUDIT_LOGS : creates
    USERS ||--o{ STATUS_HISTORIES : "changed by"
```

Perbedaan dari ERD v1.0: v1.0 menghubungkan `MONITORING_SNAPSHOTS` ke `STATUS_HISTORIES` (Audit F-22). v1.1 mengganti dengan `SNAPSHOT_KPI_VALUES`: snapshot menyimpan nilai KPI terhitung, bukan baris history.

### 2.5 Identitas dan lineage

- `activity_id` dibuat sistem saat Activity pertama kali dikonfirmasi. Stabil, tidak dipakai ulang, tidak berubah saat re-import.
- `CONCAT` (`APPS - ACTIVITY NAME`) **bukan** kunci unik. Sumber punya 2 nilai CONCAT duplikat (4 baris): "Office 365 Enable Remote Mailbox" dan "Sienna Republish Outline Agreement". Keempat baris tetap menjadi Activity terpisah. Kriteria penerimaan v1.0 meminta seluruh 3.088 baris dapat diimpor.
- Setiap Activity menyimpan rujukan ke Source Row (batch, nomor baris) yang membentuknya.
- Aturan mencocokkan baris batch baru dengan Activity yang sudah ada: **OPEN DECISION D-09**. Sampai dijawab, batch kedua tidak boleh dikonfirmasi.

### 2.6 Cardinality dan rule relasi

| Relasi | Cardinality | Status |
|---|---|---|
| Application → Activity | 1 : N | Dari sumber (kolom APPS) |
| Department → Activity | 1 : N | Dari sumber (kolom DEPT) |
| Activity → Assessment Baseline | 1 : 1 untuk import pertama. Versi saat re-import OPEN | D-09 |
| Activity → Tracking State | 1 : 1 | Desain v1.1 |
| Tracking State → Status History | 1 : N, per dimensi | Desain v1.1 |
| Activity → Automation Record | Tidak final. Satu `Job AO2` mungkin melayani banyak Activity | UNVERIFIABLE U-05, D-17 |
| Activity → Adoption Record | 1 : 0..1, hanya jika Build Status = Done | Desain v1.1 |
| Activity → Issue | 1 : N | v1.0 |
| Issue → Follow-up | 1 : N | v1.0 |
| Snapshot → KPI Value | 1 : N | Desain v1.1 |

### 2.7 Lifecycle

Tiga dimensi berdiri sendiri. Perubahan satu dimensi tidak boleh mengubah dimensi lain secara otomatis. Contoh: Build = Done tidak berarti Sharing = Done, dan tidak berarti Adoption terisi.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Candidate: import
    Candidate --> Built: Task Status Done
    Candidate --> RemovedFromScope: takeout atau decom (state model OPEN D-21)
    Built --> Candidate: dibuka kembali Admin (OPEN N-01)
    note right of Candidate
        Kosakata status build di luar nilai sumber
        (contoh In Progress) belum ada. OPEN N-01
    end note
```

Dimensi Build. Nilai yang ada di sumber (Task Status): `Done`, `Takeout`, `Confirmed Takeout by PIC`, `Decom - Still valid`, kosong. Arti dan hubungan tiga nilai takeout/decom: OPEN D-21. Kosakata status untuk pekerjaan yang sedang berjalan tidak ada di sumber: OPEN N-01.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NotShared
    NotShared --> Shared: Admin menandai sharing Done
    Shared --> NotShared: dikoreksi Admin (diaudit)
    note right of Shared
        Sumber hanya menyebut Done (667).
        Nilai lain UNVERIFIABLE U-04.
        Satu atau dua dimensi (sharing dan deployment): OPEN D-05
    end note
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NotApplicable: Build belum Done
    NotApplicable --> NotYetTriggered: Build menjadi Done
    NotYetTriggered --> PartialAutomated
    NotYetTriggered --> FullyAutomated
    PartialAutomated --> FullyAutomated
    PartialAutomated --> NotYetTriggered
    FullyAutomated --> PartialAutomated
    FullyAutomated --> NotYetTriggered
    note right of NotApplicable
        Assumption: NotApplicable adalah nilai tracking.
        Nilai mentah sumber (Not Yet Triggered pada
        2.421 baris non-Done) tetap disimpan.
        OPEN D-01
    end note
```

Dimensi Adoption: tiga nilai sumber (Fully Automated, Partial Automated, Not Yet Triggered). Bukti dan ambang waktu perpindahan status: OPEN D-11.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Open
    Open --> InProgress
    InProgress --> Resolved
    Resolved --> Open: dibuka kembali (aturan belum didefinisikan)
```

Issue memakai tiga status v1.0: Open, In Progress, Resolved. Membuka kembali Issue yang Resolved belum didefinisikan v1.0. Dicatat sebagai pertanyaan untuk TDD, bukan keputusan baru.

### 2.8 Aturan nilai: provenance dan null

**Provenance.** Setiap nilai workload dan savings membawa salah satu jenis:

| Jenis | Arti |
|---|---|
| `SOURCE` | Dari workbook, nilai mentah atau ter-normalisasi |
| `ESTIMATE` | Dihitung dengan asumsi (contoh: pengurangan 90%) |
| `ADMIN_ENTERED` | Diisi Admin, belum divalidasi |
| `VALIDATED_ACTUAL` | Punya bukti dan disahkan. Tidak ada di MVP kecuali D-13 menyetujui |

Jenis tidak boleh dicampur dalam satu total tanpa label. Estimasi tidak pernah ditampilkan sebagai actual.

**Null dan unknown.**

| Kondisi | Perlakuan |
|---|---|
| Nilai kosong | `NULL`. Alasan: `MISSING` |
| `777` atau `0` pada field yang ada di tabel placeholder yang disetujui | Nilai ter-normalisasi `NULL`, alasan `PLACEHOLDER`, nilai mentah tetap disimpan |
| `777` atau `0` pada field di luar tabel | Dipertahankan apa adanya. Tidak diubah |
| Workload kosong | `UNKNOWN`. Bukan nol. Total menampilkan jumlah baris unknown di sampingnya |

Tabel placeholder per field **belum ada**: UNVERIFIABLE U-01, **OPEN DECISION D-08**. Dokumen Knowledge menyebut Flag, Effort, Tools, Category Action, New Target "dll". `0` bisa jadi nilai sah di field numerik (Durasi, Event Per Month). Aturan bawaan v1.1: field yang tidak ada di tabel tidak diubah.

**Klasifikasi.** `New Improvement Category Fixed` adalah satu-satunya kategori final. `Improvement Category` dan `Improvement Category2` adalah versi lama dan tidak dipakai di KPI atau dashboard.

### 2.9 Skenario uji model

Skenario menguji model terhadap kasus tepi. Kolom "Aturan penentu" menunjukkan keputusan yang menentukan jawaban. Tidak ada jawaban yang dipilih atas nama Admin.

| # | Skenario | Yang pasti | Yang OPEN |
|---|---|---|---|
| S1 | Admin mengubah Activity Done kembali ke status lain | Baseline tetap 667 Done. Perubahan tercatat di history dan audit | Dashboard menampilkan 666 atau 667? D-07, N-01 |
| S2 | Aplikasi milik automation Done di-dismantle kemudian | Nilai mentah dan history tetap | Status adoption, dan masuk atau keluar dari penyebut: D-10, D-21 |
| S3 | Re-import bulan depan, nama aktivitas berubah | `activity_id` lama tidak boleh hilang | Sama atau baru: D-09 |
| S4 | Activity Done tanpa workload (ada 38 baris tanpa workload) | Workload `UNKNOWN`, bukan nol. Tetap dihitung di jumlah Built | Tampilan di savings: D-14 |
| S5 | Automation shared tapi tidak dipakai 4 bulan | Sharing dan Adoption dicatat terpisah | Keputusan Admin atau aturan ambang: D-11 |
| S6 | Admin mengisi kategori pada 1 dari 3 baris tanpa kategori | Baseline tidak diubah | Override diaudit atau correction import: D-06 |
| S7 | Partial menjadi Fully di tengah bulan | History mencatat tanggal perubahan | Isi snapshot weekly dan monthly: D-16 |
| S8 | 5 baris Automate terblokir takeout | Ada di 813, tidak ada di 738 | Terlihat di dashboard atau tidak: D-02 |
| S9 | Baris di file lama tidak ada di file re-import | Activity tidak dihapus. Baseline tetap | Ditandai apa: D-09 |
| S10 | Dua baris dengan CONCAT sama | Dua `activity_id` berbeda, ditandai duplikat | Tidak ada |

------------------------------------------------------------------------

## 3. System Overview dan Architecture

### 3.1 Arsitektur

Stack tetap dari v1.0: React + TypeScript, Tailwind CSS, FastAPI, PostgreSQL, SQLAlchemy + Alembic, Chart.js, Docker. Hosting dan autentikasi/SSO: **OPEN DECISION D-18**. Tidak ada provider yang dipilih di dokumen ini.

```mermaid
flowchart TB
    Admin --> FE["React + TypeScript"]
    FE -->|"/api/v1"| API["FastAPI (modular monolith)"]
    API --> IMP["imports"]
    API --> ACT["activities"]
    API --> TRK["tracking"]
    API --> ISS["issues"]
    API --> WRK["workload"]
    API --> KPI["kpi"]
    API --> REP["reporting"]
    API --> AUD["audit"]
    API --> AUTH["auth"]
    IMP --> DB[("PostgreSQL")]
    ACT --> DB
    TRK --> DB
    ISS --> DB
    WRK --> DB
    KPI --> DB
    REP --> DB
    AUD --> DB
    AUTH --> DB
```

### 3.2 Batas modul (konseptual)

```text
backend (modul, bukan struktur folder final)
├── imports/     staging, validasi, konfirmasi, rollback, lineage
├── activities/  identitas, query, baseline (read-only)
├── tracking/    status build/sharing/adoption, history, automation, adoption record
├── issues/      issue dan follow-up
├── workload/    perhitungan dan provenance
├── kpi/         definisi KPI, filter populasi (satu tempat)
├── reporting/   snapshot, laporan, export
├── audit/       audit log
└── auth/        autentikasi (provider OPEN D-18)
```

Aturan batas:

- Hanya `kpi/` yang memuat rumus KPI. Dashboard, laporan, dan export memanggil `kpi/`. Ini mencegah angka berbeda di tiga tempat.
- Hanya `imports/` yang menulis ke Lapisan 1 dan 2.
- `tracking/` tidak punya akses tulis ke Lapisan 2.

### 3.3 Prinsip desain (senior engineer, ponytail)

Desain dipertahankan sekecil yang memenuhi MVP. Setiap item berikut adalah hal yang **sengaja tidak ditambahkan**:

| Tidak ditambahkan | Alasan | Kapan ditinjau ulang |
|---|---|---|
| Microservice, message broker, job queue | 3.088 baris. Import dan snapshot cukup berjalan sinkron atau sebagai tugas terjadwal sederhana | Jika import melebihi batas waktu request yang diuji |
| Cache atau materialized view untuk KPI | KPI dihitung dari query langsung. Target 3 detik belum diuji (v1.0 §10) | Jika uji performa gagal |
| Workflow engine atau EAV generik | Lifecycle hanya tiga status kecil | Jika status berbeda per tim |
| Role selain Admin | MVP admin-only. Struktur RBAC disiapkan, role lain tidak dibuat | Saat viewer disetujui (D-18) |
| Fitur AI | Rekomendasi v1.0 §14 dipertahankan | Setelah tracking akurat |
| Kode pemetaan nilai tersebar | Normalisasi ejaan dan placeholder disimpan sebagai tabel data, bukan `if` di banyak tempat | Selalu |

Rumus KPI dihitung dari data, bukan disimpan. Snapshot hanya menyimpan hasil hitung untuk riwayat.

------------------------------------------------------------------------

## 4. Import, Validation, dan Identitas

### 4.1 Alur import

```mermaid
sequenceDiagram
    actor Admin
    participant API as Import API
    participant Stg as Lapisan 1 (staging)
    participant Val as Validator
    participant Base as Lapisan 2 (baseline)
    Admin->>API: unggah file
    API->>Stg: buat Import Batch UPLOADED, simpan Source Row mentah
    API->>Val: validasi
    Val->>Stg: tulis Validation Finding
    Val-->>Admin: laporan: blocking, warning, rekonsiliasi
    alt ada temuan blocking
        Admin-->>API: batch REJECTED
    else tanpa blocking
        Admin->>API: konfirmasi (mengakui warning)
        API->>Base: buat Activity dan Assessment Baseline
        API->>Stg: batch CONFIRMED
    end
    opt rollback (aturan OPEN D-09)
        Admin->>API: rollback batch
        API->>Base: batalkan efek batch
        API->>Stg: batch ROLLED_BACK
    end
```

### 4.2 Status Import Batch

```mermaid
stateDiagram-v2
    direction LR
    [*] --> UPLOADED
    UPLOADED --> VALIDATED
    VALIDATED --> REJECTED: ada blocking atau Admin menolak
    VALIDATED --> CONFIRMED: Admin konfirmasi
    CONFIRMED --> ROLLED_BACK: syarat rollback OPEN D-09
    REJECTED --> [*]
    ROLLED_BACK --> [*]
```

### 4.3 Validasi

Klasifikasi blocking dan warning adalah usulan desain untuk diverifikasi di TDD.

| Tingkat | Contoh | Akibat |
|---|---|---|
| Blocking | File tidak terbaca; header wajib hilang atau ganda; baris tidak dapat diberi nomor | Batch tidak bisa dikonfirmasi |
| Warning | CONCAT duplikat; `777`/`0`; variasi ejaan; kategori final kosong; Workload ≠ Durasi × Event; baris Done dengan Tools = Not Automate | Admin harus mengakui sebelum konfirmasi. Nilai tidak diperbaiki otomatis |

Laporan rekonsiliasi per batch menampilkan: jumlah baris, jumlah kolom, jumlah per kategori final, 813 candidates, jumlah Task Status Done, distribusi adoption pada Done, jumlah baris unknown workload. Untuk file referensi 4 Des 2026, hasil dibandingkan dengan Source Figures (bagian 1.4). Untuk file lain tidak ada angka acuan.

### 4.4 Daftar anomali sumber

Dari Knowledge §6 dan audit. Perlakuan: ditandai saat import, nilai mentah dipertahankan, tidak diperbaiki otomatis.

| # | Anomali | Ukuran | Status |
|---|---|---|---|
| A-01 | Placeholder `777` dan `0` | Daftar field belum ada | UNVERIFIABLE U-01 |
| A-02 | Ejaan tidak konsisten (`Shell script`/`Shell Script`, `Aion`/`AION`, `AI Adopt`/`AI Adoption`, `take Out`/`Take Out`) | Daftar lengkap belum ada | Peta normalisasi perlu dari workbook (U-01) |
| A-03 | `Workload AO Tertrigger` outlier (maks 7.889.400, total sekitar 38 juta) | Kolom tidak dipercaya sebelum validasi | Dikeluarkan dari total tepercaya. Nilai tetap terlihat (D-13) |
| A-04 | Kolom kosong total: Target Deployment, QA, Module AO, Notes AO Tertrigger | 4 kolom | Tidak dipakai untuk progress |
| A-05 | Dev/QC hanya terisi 108 baris | 108 dari 667 Done | Tidak mewakili seluruh Done |
| A-06 | Tools Automation = Not Automate pada 2 baris Done; 5 baris Automate belum Done karena takeout | 2 dan 5 | Ditandai. Identitas baris UNVERIFIABLE (U-02) |
| A-07 | 38 baris tanpa Workload; 9 tanpa AO/Manual; 3 tanpa kategori final | 38, 9, 3 | Workload unknown, bukan nol. 3 baris: D-06 |
| A-08 | 2 CONCAT duplikat | 4 baris | Activity terpisah, ditandai |
| A-09 | 51 baris Current Status `Assessment` | 51 | Arti UNVERIFIABLE (U-03). Bisa tumpang tindih dengan 3 baris A-07 |
| A-10 | 29 baris Not Yet Triggered tidak masuk 4 alasan yang disebut (210 − 181) | 29 | UNVERIFIABLE (U-06). Tidak ada alasan yang diisi sendiri (D-10) |
| A-11 | FMC/Mobile: 2.783 + 249 + 44 = 3.076, 12 baris tanpa label | 12 | Tidak disebut di catatan kualitas Knowledge |
| A-12 | Total workload per kategori = 207.626 vs total 207.636 | 10 menit | Penyebab UNVERIFIABLE (U-07) |
| A-13 | 8 baris Done tanpa target bulan | 8 | Dari Knowledge §4.1 |

### 4.5 Rollback dan re-import

- Rollback batch pertama aman karena belum ada tracking yang ditulis. Prinsip ini tidak OPEN.
- Rollback atau re-import setelah tracking ada, frekuensi re-import, aturan matching, perlakuan baris yang hilang dari file: **OPEN DECISION D-09**.
- Apapun jawaban D-09: Lapisan 3 tidak boleh hilang saat import (v1.0 §10 "data tracking tidak hilang saat import"), dan baseline lama tidak ditimpa.

------------------------------------------------------------------------

## 5. KPI Specification

### 5.1 Populasi (jangan dicampur)

```mermaid
flowchart TD
    A["Semua Activity: 3.088"] --> B["Automation Candidate: 813 (Automate 672 + To Be Automated 141)"]
    B --> C["Valid Candidate: 738 (U-02)"]
    C --> D["Built / Done: 667"]
    B -. "75 baris takeout/decom dikeluarkan hanya untuk 738" .-> C
    D --> E["Fully Automated 434"]
    D --> F["Partial Automated 23"]
    D --> G["Not Yet Triggered 210"]
    C --> H["Masih terbuka: 71 (738 - 667)"]
    A --> I["Non-Done: 2.421, semuanya Not Yet Triggered di sumber, bukan adoption"]
```

Catatan diagram: 667 sebagai bagian dari 813 adalah **Assumption** (semua Done adalah kategori Automate; Audit R21). Dokumen Knowledge tidak menyatakannya.

### 5.2 Register KPI

Setiap KPI wajib punya populasi, formula, exclusion, periode, dan jenis (v1.0 aturan KPI). Definisi di bawah **tidak diubah** dari v1.0 dan Knowledge. Penambahan kolom populasi mengikuti Knowledge §4.2 dan §5. Apakah aturan "selalu tulis populasi" jadi persyaratan: **D-01**.

| ID | KPI | Populasi | Numerator | Denominator | Exclusion | Periode | Jenis | Source Figure |
|---|---|---|---|---|---|---|---|---|
| K-01 | Total Activities | Semua Activity | Jumlah Activity | tidak ada | tidak ada | Live / snapshot | Source | 3.088 |
| K-02 | Automation Built | Semua Activity | Build Status = Done | tidak ada | tidak ada | Live / snapshot | Source | 667 |
| K-03 | Build Progress | Automation Candidate | 667 Done | Automate + To Be Automated | Takeout dan Dismantled tidak dihitung di numerator. Berlaku untuk penyebut: **D-02** | Live / snapshot | Source | 82,0% (667/813) |
| K-04 | Valid-Candidate Progress | Valid Automation Candidate | Done | 813 dikurangi baris takeout/decom | Aturan baris UNVERIFIABLE (U-02), D-02 | Live / snapshot | Source | 90,4% (667/738) |
| K-05 | Adoption (Fully) | Built (Done) | Fully Automated | 667 Done | Tidak ada (43 baris app dihentikan tetap di penyebut menurut v1.0 §5.3: D-10) | Live / snapshot | Source | 65,1% (434/667) |
| K-06 | Partial share | Built | Partial Automated | Done | Tidak ada | Live / snapshot | Source | 3,4% (23/667) |
| K-07 | Not Yet Triggered share | Built | Not Yet Triggered | Done | Tidak ada | Live / snapshot | Source | 31,5% (210/667) |
| K-08 | Estimated Savings | Built, workload diketahui | Workload − Workload after | tidak ada | Workload unknown tidak dihitung. Jumlah unknown ditampilkan | Menit/bulan (run-rate, N-03) | **Estimasi** | 33.683 min/bulan (sekitar 561 jam) |
| K-09 | Baseline Workload | Semua Activity, workload diketahui | Σ Durasi × Event Per Month | tidak ada | Unknown tidak dihitung nol | Menit/bulan | Source | 207.636 min/bulan |
| K-10 | Sharing Done | Semua Activity | Sharing Status = Done | tidak ada | tidak ada | Live / snapshot | Source | 667 (identik dengan K-02 hanya dalam jumlah, U-04) |
| K-11 | Open Issues dan Overdue Follow-up | Issue | Status ≠ Resolved; target date lewat | tidak ada | tidak ada | Live / snapshot | Admin-entered | Tidak ada di sumber |

Rumus:

```text
Workload        = Durasi (Menit) × Event Per Month
Workload after  = 10% × Workload                       (asumsi flat; parameter)
Estimated savings = Workload − Workload after          (hanya Task Status = Done)
Build Progress  = Done / (Automate + To Be Automated) × 100%
Adoption        = Fully Automated / Done × 100%
```

Pembulatan: Knowledge menyebut 33.683 dari 37.425 × 0,9 = 33.682,5. Aturan pembulatan KPI ditetapkan di TDD.

KPI kandidat dari Knowledge yang tidak ada di v1.0 (Audit F-12): `% AO` (27,1% menjadi 47,5%), kepatuhan target bulan (Done dalam target 659 = 75,1%), progress per Team QC, progress per aplikasi, distribusi tool. **Belum menjadi KPI MVP** sampai **D-12** dijawab. Progress per Department ada di Knowledge §4.1 dan dapat dihitung dari K-03.

### 5.3 Aturan pencampuran

1. 667 adalah numerator K-03 dan K-04, dan penyebut K-05 sampai K-07. Tidak pernah penyebut build.
2. 434, 23, 210 tidak dibagi 813, 738, atau 3.088.
3. 2.631 adalah hitungan atas semua baris, bukan adoption.
4. Estimasi tidak dijumlah atau dibandingkan dengan actual tanpa label.
5. Setiap kartu KPI di UI menampilkan: nilai, populasi, jenis (Source/Estimate/Actual), dan as-of (live atau snapshot tanggal).

### 5.4 Dashboard

KPI utama v1.0 (Total Activities, Automation Done, Build Progress, Fully/Partial/Not Yet Triggered, Workload Savings) tetap, dengan label populasi dan jenis dari 5.2. Filter: Division, Department, Application, Team QC, Activity Type, Automation Tool, Improvement Category (kategori final). Target respons di bawah 3 detik pada beban normal masih target, bukan hasil ukur.

Angka Source Figures yang tampil sebelum ada data live harus diberi label "Source Figure, bukan data live" (v1.0 §7.2).

------------------------------------------------------------------------

## 6. Workload dan Savings

### 6.1 Komponen

| Komponen | Sumber | Jenis |
|---|---|---|
| Durasi (Menit) | Kolom sumber | SOURCE |
| Event Per Month | Kolom sumber | SOURCE |
| Workload (sumber) | Kolom `Workload`. Cocok dengan Durasi × Event di 98,8% baris | SOURCE |
| Workload (hitung) | Durasi × Event Per Month | SOURCE-derived |
| Durasi after, Workload after | 10% dari Durasi, setelah automation. Selalu flat di sumber | ESTIMATE |
| Workload AO After, Workload Manual After | Pecahan setelah automation | SOURCE |
| Workload Manual Triggered, Total Workload Manual yang Tertrigger, Workload AO Tertrigger | Kolom sumber, outlier ekstrem | Tidak tepercaya sebelum validasi (D-13) |

Jika Workload (sumber) dan Workload (hitung) berbeda: simpan keduanya, tampilkan selisih. Mana yang berwenang: **OPEN DECISION D-14**.

### 6.2 Estimasi versus actual

```mermaid
flowchart LR
    A["Baseline Workload (SOURCE)"] --> E["Estimated Savings = 90% x Workload (ESTIMATE, Done saja)"]
    T["Workload Tertrigger (SOURCE, tidak tepercaya)"] -. "tidak masuk total tepercaya" .-> X["Total tepercaya"]
    E --> X2["Ditampilkan berlabel ESTIMATE"]
    V["Bukti hemat actual (D-13)"] --> VA["VALIDATED_ACTUAL (jika disetujui)"]
```

Aturan:

- 33.683 menit/bulan adalah estimasi atas **seluruh 667 Done**, termasuk Partial (workload 6.505) dan Not Yet Triggered (3.420). Ini sesuai definisi sumber, tetapi pembaca bisa salah menafsirkan sebagai penghematan yang sudah berjalan. Populasi estimasi (semua Done, atau hanya yang berjalan): **D-04**. Tampilkan populasi di sebelah angka.
- Definisi savings di tabel KPI mencakup "Done saja" dan "estimasi": **D-03**.
- Nilai `Workload AO Tertrigger` yang belum divalidasi dikeluarkan dari total tepercaya, tetap terlihat, tidak dihapus.
- Parameter 10% disimpan sebagai parameter terdokumentasi, bukan konstanta tersebar.
- Arti "hemat bulan ini": run-rate menit/bulan atau kumulatif: **N-03**.

------------------------------------------------------------------------

## 7. Functional Design

Fungsi v1.0 dipertahankan. Bagian ini mencatat penyesuaian saja.

### 7.1 Activity Tracker

Kolom: Activity ID (internal), Application, Activity Name, Department, Team QC, Final Category, Build Status, Sharing Status, Adoption Status, Last Updated. Fitur: search, filter, sort, detail, history, export. Field baseline tampil read-only. Tidak ada endpoint yang dapat mengubahnya.

### 7.2 Automation Tracker

Informasi: nama automation (Job AO2), rujukan Activity, Tools Automation, Category Action, Dev PIC, target selesai, Build Status, repo/doc, sharing. Sistem membedakan Built dari Adopted dari Shared. Relasi Automation ke Activity: D-17.

### 7.3 Adoption Monitoring

Hanya untuk Activity yang Built. Untuk Not Yet Triggered tampil: reason, last known activity, follow-up, PIC, target, status follow-up. Reason sumber dipertahankan: tidak ada aktivitas sekitar 3 bulan (98), aplikasi dihentikan (43), tidak ada aktivitas sejak handover (27), aktif kurang dari 1 bulan dan perlu validasi (13). Jumlahnya 181 dari 210. 29 sisanya tidak diberi alasan oleh sistem (U-06, D-10). Alasan "aktif kurang dari 1 bulan" menjelaskan umur, bukan penyebab tidak dipakai. Cara menampilkannya: D-10.

Dasar bukti perubahan adoption oleh Admin: D-11.

### 7.4 Issue dan Follow-up

Field v1.0 dipertahankan: Issue ID, Activity ID, Title, Description, Priority (High/Medium/Low), Follow-up Action, Assigned PIC, Target Date, Status (Open/In Progress/Resolved), Resolution Notes. Hubungan follow-up adoption dan Issue: D-17. Master PIC: D-15.

### 7.5 Workload Analytics

Menampilkan: baseline workload, workload after, estimated savings, workload manual, workload AO. Actual triggered hanya jika valid (D-13). Estimasi dan actual selalu terpisah.

### 7.6 Navigasi

Dashboard; Activity Tracker; Automation Tracker; Adoption Monitoring; Issue dan Follow-up; Workload Analytics; Weekly dan Monthly Reports; Audit Trail; Settings dan Data Import. Tidak berubah.

------------------------------------------------------------------------

## 8. Monitoring, Snapshot, Laporan, Audit

### 8.1 Alur monitoring

```mermaid
flowchart LR
    U["Update dari PIC (di luar aplikasi)"] --> Adm["Admin mengisi Tracking State"]
    Adm --> H["Status History + Audit Log"]
    H --> Live["KPI live (dari kpi/)"]
    Live --> W["Snapshot weekly"]
    Live --> M["Snapshot monthly"]
    W --> RW["Laporan weekly"]
    M --> RM["Laporan monthly"]
    H --> RW
    M --> CMP["Perbandingan bulan sebelumnya"]
```

### 8.2 Snapshot

Sifat tetap (steering dan v1.0): snapshot berisi KPI terhitung, disimpan terpisah dari status terbaru, dan immutable setelah final. Laporan monthly memakai snapshot historis, bukan hanya kondisi terbaru.

| Snapshot | Isi (v1.0 §8) |
|---|---|
| Weekly | Total Built; Build Progress; distribusi adoption; open issues; overdue follow-up; workload metrics |
| Monthly | KPI bulanan; kinerja per Department; adoption; savings; perubahan dibanding bulan sebelumnya |

Setiap snapshot mencatat: tipe, periode, waktu cut-off, versi definisi KPI, aktor, dan jenis tiap nilai.

**OPEN DECISION D-16** (aturan snapshot): pemicu (manual atau terjadwal), timezone, hari tutup weekly, cut-off monthly, koreksi terlambat, backfill sebelum snapshot pertama, bentuk immutability. **N-02**: apakah snapshot juga menyimpan keadaan per Activity atau hanya angka agregat.

Tabel 8.3 v1.0 ("November 650/420/20/210 dan Desember 667/434/23/210") adalah **angka ilustratif**. Tidak boleh dipakai sebagai data seed atau historis. Tidak dikutip di v1.1.

### 8.3 Laporan

| Laporan | Isi |
|---|---|
| Weekly | Perubahan status minggu berjalan (dari Status History); automation yang progress; aktivitas belum ter-trigger; issue dan follow-up overdue; update Admin |
| Monthly | Progress build; adoption; progress per Department; workload reduction (estimasi berlabel); perbandingan bulan sebelumnya; kendala dan rekomendasi |

Export Excel menyertakan kolom jenis (Source/Estimate/Admin-entered) dan populasi agar angka tidak lepas dari konteks.

### 8.4 Audit trail

Setiap perubahan data mencatat: aktor, aksi, entity, waktu, nilai sebelum dan sesudah. Aksi import (upload, validasi, konfirmasi, rollback) juga dicatat. Rahasia dan kredensial tidak ditulis ke log.

------------------------------------------------------------------------

## 9. API (Provisional)

Prefix `/api/v1`. Endpoint koleksi dipaginasi. Kontrak lengkap (request/response) adalah pekerjaan TDD. Yang baru di v1.1 ditandai.

| Method | Endpoint | Fungsi | Asal |
|---|---|---|---|
| GET | `/dashboard/summary` | KPI overview | v1.0 |
| GET | `/activities` | Daftar Activity | v1.0 |
| GET | `/activities/{id}` | Detail | v1.0 |
| PATCH | `/activities/{id}/tracking` | Ubah Tracking State (build, sharing, adoption). Field baseline **tidak** dapat diubah | v1.1 |
| GET | `/automations` | Daftar | v1.0 |
| PATCH | `/automations/{id}` | Ubah | v1.0 |
| GET | `/adoption` | Monitoring adoption | v1.0 |
| PATCH | `/adoption/{id}` | Ubah adoption record | v1.0 |
| GET/POST/PATCH | `/issues`, `/issues/{id}` | Issue | v1.0 |
| GET/POST/PATCH | `/issues/{id}/follow-ups` | Follow-up | v1.1 |
| GET | `/workload` | Analytics workload | v1.1 |
| GET | `/reports/weekly`, `/reports/monthly` | Laporan | v1.0 |
| GET/POST | `/snapshots` | Daftar dan buat snapshot | v1.1 |
| GET | `/exports/{type}` | Export Excel | v1.1 |
| POST | `/imports` | Unggah, buat batch UPLOADED | v1.0 (diperjelas) |
| GET | `/imports/{id}` | Laporan validasi dan rekonsiliasi | v1.1 |
| POST | `/imports/{id}/confirm` | Konfirmasi | v1.1 |
| POST | `/imports/{id}/rollback` | Rollback (syarat OPEN D-09) | v1.1 |
| GET | `/audit-logs` | Riwayat audit | v1.0 |
| (auth) | Login dan sesi | Provider OPEN D-18 | v1.1 |
| (master) | Master PIC, aplikasi, department | PIC OPEN D-15 | v1.1 |

Semua endpoint yang mengubah data mencatat aktor dan waktu.

------------------------------------------------------------------------

## 10. Security dan Non-Functional

Admin-only untuk MVP. Persyaratan v1.0 dipertahankan: autentikasi; hashing password jika akun lokal dipakai; struktur RBAC untuk ekspansi; audit log; validasi file import; backup database; proteksi endpoint. Provider autentikasi, SSO, hosting, akses viewer: **D-18**. RPO dan RTO backup belum ada (Audit F-30), dicatat untuk desain deployment.

| Area | Persyaratan |
|---|---|
| Performance | Dashboard di bawah 3 detik pada beban normal. Target, belum diukur. Definisi "beban normal" dan ukuran data uji ditulis di test plan |
| Reliability | Data tracking tidak hilang saat import |
| Maintainability | Modul seperti bagian 3.2 |
| Auditability | Perubahan dapat ditelusuri |
| Usability | Search, filter, pagination |
| Data Integrity | Baseline terpisah dari tracking. Uji otomatis: tidak ada jalur tulis tracking ke Lapisan 2 |

------------------------------------------------------------------------

## 11. Delivery Stages

Diberi nama "Stage" agar tidak bentrok dengan "Phase" harness. Isi sama dengan v1.0, dengan prasyarat keputusan.

| Stage | Isi | Prasyarat dari bagian 13 |
|---|---|---|
| 1. Foundation dan Import | Schema, lineage, import staged, validasi, baseline | D-06, D-07, D-08, D-09, D-21, workbook |
| 2. Dashboard dan Activity | KPI, dashboard, Activity search, detail | D-01, D-02, D-03 |
| 3. Automation dan Adoption | Tracking, adoption, reason, PIC, follow-up | D-05, D-10, D-11, D-15, D-17, N-01 |
| 4. Issue | Issue, follow-up, overdue, history | D-17 |
| 5. Reporting dan Analytics | Snapshot, laporan, perbandingan, workload, export | D-04, D-12, D-13, D-14, D-16, N-02, N-03 |
| 6. Test dan Deployment | Fungsional, rekonsiliasi, security, UAT, deployment | D-18, persetujuan rilis Admin |

Tidak ada agen yang melakukan deployment. Persetujuan rilis ada pada Admin.

------------------------------------------------------------------------

## 12. Acceptance Criteria

Dapat ditelusuri ke bagian dokumen. Kriteria bergantung keputusan ditandai.

- [ ] AC-01 Seluruh 3.088 baris file referensi dapat diimpor dan direkonsiliasi (4.3). Butuh workbook.
- [ ] AC-02 Kategori final hasil impor sama dengan sumber: 1.078 / 767 / 672 / 231 / 196 / 141 / 3 (1.4, Knowledge §3.1).
- [ ] AC-03 Setiap Activity punya `activity_id` internal dan rujukan Source Row. Dua CONCAT duplikat menjadi Activity terpisah (2.5).
- [ ] AC-04 Tracking tidak dapat mengubah Assessment Baseline. Ada uji otomatis (2.2).
- [ ] AC-05 Build, Sharing, Adoption dapat berubah secara independen dan masing-masing punya history (2.7).
- [ ] AC-06 KPI K-01 sampai K-11 tampil dengan populasi dan jenis, sesuai register (5.2). K-04 menunggu D-02 dan U-02.
- [ ] AC-07 Workload kosong tampil sebagai unknown dengan jumlahnya. Tidak pernah nol (2.8).
- [ ] AC-08 Savings berlabel ESTIMATE. Tidak tercampur dengan actual (6.2).
- [ ] AC-09 Workload AO Tertrigger tidak masuk total tepercaya (6.2).
- [ ] AC-10 Batch import dapat divalidasi, ditolak, dikonfirmasi. Rollback batch pertama berhasil dan tercatat (4.1, 4.5).
- [ ] AC-11 Snapshot weekly dan monthly dapat dibuat, tidak bisa diubah setelah final, dan laporan memakainya (8.2). Detail menunggu D-16.
- [ ] AC-12 Setiap perubahan tercatat di audit log dengan aktor, aksi, entity, waktu, sebelum, sesudah (8.4).
- [ ] AC-13 Laporan dan export dapat dihasilkan dengan kolom jenis dan populasi (8.3).
- [ ] AC-14 Pada file referensi 4 Des 2026, hasil KPI cocok dengan Source Figures (1.4). Pengecualian: nilai dengan status UNVERIFIABLE.

------------------------------------------------------------------------

## 13. Open Decisions

Tidak ada keputusan di bagian ini yang dipilih. Setiap baris: masalah, dampak pada desain, opsi. Jawab per ID. Jawaban umum "ya" tidak dibaca sebagai persetujuan. Opsi "Lainnya" selalu tersedia. Urutan opsi tidak menandakan preferensi.

Kolom "Gate" memakai G1 sampai G5 dari audit (bagian 2.4): G1 populasi KPI, G2 model baseline/tracking, G3 tabel placeholder, G4 matching dan re-import, G5 workbook tersedia.

### 13.1 D-01 sampai D-21 (dari audit, ID dipertahankan)

| ID | Masalah | Dampak desain | Opsi | Gate |
|---|---|---|---|---|
| **D-01** OPEN DECISION | KPI Status Triggered tidak menyebut populasi. Seluruh baris: Not Yet Triggered 2.631. Pada Done: 210. 2.421 baris non-Done bernilai Not Yet Triggered di sumber | Format register KPI (5.2); apakah ada nilai Adoption "Not Applicable" (2.7); label dashboard | A) Setiap definisi KPI wajib menyebut populasi. B) Pertahankan wording v1.0 dan andalkan konteks. C) Lainnya | G1 |
| **D-02** OPEN DECISION | "Takeout/Dismantled dikeluarkan dari build progress" bertentangan dengan 82,0% (penyebut 813 memuat 75 baris takeout/decom) | Definisi K-03 dan K-04; filter populasi; skenario S8 | A) Headline 667/813 = 82,0% tetap. Exclusion hanya untuk KPI berlabel 667/738 = 90,4%. B) Headline memakai 738. C) Lainnya | G1 |
| **D-03** OPEN DECISION | Tabel KPI v1.0 menulis savings tanpa filter Done. Bagian 3.6 dan Knowledge membatasi pada Done. Tanpa filter: 207.636 × 90% = 186.872 (ilustrasi) vs 33.683 | Definisi K-08 | A) Done saja, berlabel estimasi. B) Lainnya | G1 |
| **D-04** OPEN DECISION | Estimasi 33.683 mencakup 210 Not Yet Triggered dan 23 Partial | Populasi K-08 | A) Semua Done (33.683). B) Fully Automated saja (24.750, perhitungan ilustrasi 27.500 × 90%). C) Tampilkan keduanya tanpa headline. D) Lainnya. Pada semua opsi angka tetap estimasi | tidak |
| **D-05** OPEN DECISION | Sharing 667 identik dengan Done dalam jumlah. Target Deployment kosong. v1.0 menyatukan "sharing/deployment" | Jumlah field dimensi (2.7); nilai awal sharing setelah import | A) Satu dimensi (Sharing Status). B) Dua dimensi. Nilai awal setelah import: salin sumber (667), atau kosong sampai Admin konfirmasi, atau lainnya | tidak |
| **D-06** OPEN DECISION | 3 baris tanpa kategori final ("perlu dilengkapi"). 51 baris Current Status `Assessment` belum jelas. Baseline immutable | Jalur melengkapi baris; apakah ada override | A) Baseline tetap, pelengkapan sebagai override teraudit di tracking. B) Tetap unclassified. C) Pelengkapan lewat correction import. D) Lainnya. Pertama konfirmasi arti 51 baris dari workbook | G2 |
| **D-07** OPEN DECISION | "Nilai saat ini" belum didefinisikan: tracking mulai dari salinan status impor atau kosong; dashboard membaca yang mana | Aturan baca KPI; skenario S1 | A) Tracking mulai sebagai salinan, dashboard membaca nilai tracking terbaru. B) Tracking mulai kosong, dashboard membaca baseline sampai ada update. C) Lainnya | G2 |
| **D-08** OPEN DECISION | Daftar field 777/0 berakhir "dll". `0` bisa sah di field numerik. Daftar field, peta ejaan, dan anomali butuh workbook | Tabel placeholder (2.8), peta normalisasi, import validator | A) Tabel per field dari workbook, disetujui Admin sebelum schema. B) Pertahankan wording v1.0. C) Lainnya. Pertanyaan terkait: dapatkah workbook diberikan di luar version control | G3, G5 |
| **D-09** OPEN DECISION | Tidak ada aturan matching antar import dan kebijakan re-import. CONCAT tidak unik | Identitas Activity (2.5); versi baseline; rollback; baris hilang | A) Tetapkan aturan setelah analisis duplikat di workbook. B) Tetapkan kunci sekarang. C) Lainnya | G4 |
| **D-10** OPEN DECISION | 43 Not Yet Triggered berstatus app dihentikan tetap di penyebut 667. 29 baris tanpa alasan tersebut | Tampilan adoption dan reason; K-05 | A) 43 tetap di penyebut, tambah angka kedua berlabel. B) Wording v1.0 saja. C) Keluarkan dari adoption. D) Lainnya. Untuk 29: tampilkan "alasan tidak tercatat", atau lainnya | tidak |
| **D-11** OPEN DECISION | Admin satu-satunya pengubah dan platform eksternal di luar scope. Dasar bukti adoption tidak ada. "Sekitar 3 bulan" tidak ditetapkan sebagai ambang | Field bukti di Adoption Record; ada atau tidak aturan otomatis | A) Penilaian Admin dengan catatan bertanggal, tanpa ambang. B) Ambang terdefinisi (misalnya tidak ada aktivitas N hari). C) Lainnya | tidak |
| **D-12** OPEN DECISION | KPI di Knowledge yang tidak ada di v1.0: % AO, kepatuhan target bulan, progress per Team QC dan per aplikasi, distribusi tool. "Meleset dari target" tidak didefinisikan | Isi register KPI, dashboard, laporan | Untuk tiap KPI: A) MVP. B) Setelah MVP. C) Tidak diperlukan | tidak |
| **D-13** OPEN DECISION | Tidak ada aturan validitas untuk `Workload AO Tertrigger` dan actual savings. Unit dan periode kolom tidak dinyatakan | Ada atau tidak entity `actual_savings_evidence`; label VALIDATED_ACTUAL | A) Definisikan aturan setelah profil outlier dari workbook. B) Tidak ada di MVP. C) Lainnya | tidak |
| **D-14** OPEN DECISION | Workload sumber dan hitung berbeda (38 baris kosong atau tidak cocok) | K-08, K-09; kolom workload di baseline | A) Hitung berwenang. B) Sumber berwenang. C) Simpan keduanya, Admin memutuskan per baris. D) Lainnya | tidak |
| **D-15** OPEN DECISION | Tidak ada master PIC di entity list v1.0. Dev/QC terisi 108 baris, QA kosong, Team QC berisi nama orang | Entity `pics`; isian Assigned PIC; visibilitas nama di laporan | Sumber: A) Master dibuat Admin manual. B) Diambil dari kolom Dev/QC/Team QC lalu dikurasi Admin. C) Teks bebas tanpa master. D) Lainnya. Visibilitas nama: A) Admin saja. B) Tampil di laporan dan export. C) Lainnya | tidak |
| **D-16** OPEN DECISION | Aturan snapshot tidak ada | Entity snapshot, jadwal, isi, koreksi, laporan | Pemicu: manual / terjadwal / keduanya. Koreksi terlambat: snapshot pengganti / koreksi dengan audit / tidak ada. Backfill: tidak ada / rekonstruksi dari history / input manual. Timezone, hari tutup weekly, cut-off monthly: nilai dari Admin | tidak |
| **D-17** OPEN DECISION | Satu Job AO2 mungkin melayani banyak Activity (angka di contoh Job AO2 tidak jelas: hitungan atau bagian nama). Follow-up Not Yet Triggered hampir sama dengan Issue | Cardinality `automation_records`; entity follow-up | Automation: A) Satu Activity satu Automation. B) Satu Automation banyak Activity. C) Putuskan setelah workbook. Follow-up NYT: A) Adalah Issue. B) Follow-up terpisah di Adoption Record. C) Keduanya terhubung | G5 |
| **D-18** OPEN DECISION | Hosting, provider autentikasi atau SSO, akses viewer belum diputuskan. Autentikasi itu sendiri sudah disyaratkan v1.0 §9 | Modul `auth/`, deployment, RBAC | Hosting: on-premise internal / cloud internal / lainnya. Autentikasi: akun lokal dengan hashing / SSO organisasi / lainnya. Viewer: tidak di MVP / read-only / lainnya. Atau tetap OPEN | tidak |
| **D-19** OPEN DECISION | Steering menisbahkan fakta Knowledge ke SDD (207.636, 738, 667 sharing, Workload AO Tertrigger) dan menyebut "autentikasi" sebagai OPEN | Hanya dokumen steering. Tidak ada dampak desain sistem | A) Koreksi setelah v1.1 disetujui. B) Koreksi sekarang sebagai tugas terpisah. C) Biarkan. D) Lainnya | tidak |
| **D-20** OPEN DECISION | Kapan memulai TDD | Urutan kerja | A) Tunggu G1 sampai G5 tertutup. B) Mulai TDD pada bagian yang tidak bergantung keputusan terbuka. C) Lainnya | n/a |
| **D-21** OPEN DECISION | Terminologi (2.1); model status untuk Takeout, Dismantled, Decom, Confirmed Takeout by PIC (empat istilah di dua kolom); kapan `GLOSSARY.md` dan ADR boleh dibuat | Wording seluruh dokumen; model status build; filter K-04 | Istilah: terima / ubah / tolak per baris 2.1. Model status removal: A) Satu state model turunan. B) Pertahankan dua kolom sumber tanpa model. C) Lainnya. GLOSSARY/ADR: sekarang / setelah v1.1 disetujui / tidak | tidak |

### 13.2 Keputusan baru dari penyusunan v1.1

| ID | Masalah | Dampak desain | Opsi | Gate |
|---|---|---|---|---|
| **N-01** OPEN DECISION | Sumber hanya punya nilai Task Status: Done, Takeout, Confirmed Takeout by PIC, Decom - Still valid, kosong. v1.0 menyiratkan status "In Progress" (skenario audit S1), tetapi kosakata status build di tracking tidak ada. Apakah Done boleh dibuka kembali juga tidak ada | Nilai enum Build Status; lifecycle 2.7; S1 | Kosakata: A) Hanya nilai sumber. B) Nilai sumber ditambah status pekerjaan (daftar dari Admin). C) Lainnya. Done dibuka kembali: A) Boleh, diaudit dengan alasan. B) Tidak boleh. C) Lainnya | tidak |
| **N-02** OPEN DECISION | Laporan weekly meminta "daftar aktivitas belum ter-trigger" dan "perubahan status". Snapshot yang hanya menyimpan angka agregat tidak bisa menampilkan daftar pada tanggal lampau | Ada atau tidak `snapshot_activity_states`; ukuran data; kemampuan drill-down laporan lama | A) Agregat saja. Daftar lampau direkonstruksi dari Status History. B) Agregat plus keadaan per Activity. C) Lainnya | tidak |
| **N-03** OPEN DECISION | 33.683 menit/bulan adalah run-rate bulanan. Knowledge §7 mengajukan "berapa jam dihemat bulan ini". Hemat kumulatif butuh tanggal go-live per automation, dan Target Deployment kosong (UNVERIFIABLE) | Definisi K-08, laporan monthly | A) Hanya run-rate menit/bulan. B) Juga kumulatif (butuh tanggal go-live yang belum ada di sumber). C) Lainnya | tidak |

------------------------------------------------------------------------

## 14. Unverifiable Register

Tidak ada angka atau pemetaan yang dibuat untuk item ini. Semua butuh `raw_eod.xlsx` kecuali dinyatakan lain.

| ID | Item | Dibutuhkan untuk | Keputusan terkait |
|---|---|---|---|
| U-01 | Daftar field placeholder `777`/`0` dan peta ejaan | Tabel placeholder, validator | D-08 |
| U-02 | Identitas baris 5, 69, 1 yang membentuk 738; kaitan nilai Task Status dengan angka itu; 5 baris Automate blokir takeout; 2 baris Done Tools = Not Automate | K-04, anomali A-06 | D-02, D-08 |
| U-03 | Arti 51 baris `Assessment` dan tumpang tindih dengan 3 baris tanpa kategori | Jalur kelengkapan baseline | D-06 |
| U-04 | Apakah 667 Sharing Done adalah baris yang sama dengan 667 Done; nilai sharing selain Done | Dimensi sharing, K-10 | D-05 |
| U-05 | Kardinalitas Job AO2 ke Activity; arti angka di akhir nama contoh | Relasi automation | D-17 |
| U-06 | Reason untuk 29 baris Not Yet Triggered di luar empat alasan | Tampilan reason | D-10 |
| U-07 | Penyebab selisih 10 menit workload kategori vs total (207.626 vs 207.636) | Rekonsiliasi workload | D-08 |
| U-08 | Duplikat CONCAT di tingkat baris dan analisis kandidat kunci matching | Aturan matching | D-09 |
| U-09 | Profil outlier `Workload AO Tertrigger`; unit dan periode kolom | Aturan validitas | D-13 |
| U-10 | 12 baris FMC/Mobile tanpa label | Normalisasi | D-08 |
| U-11 | Asumsi bahwa 667 Done semuanya kategori Automate (Audit R21) | Diagram populasi 5.1 | D-02 |
| U-12 | Ketepatan Knowledge sebagai ringkasan workbook | Semua Source Figures | tidak ada (butuh workbook) |

------------------------------------------------------------------------

## 15. Langkah berikutnya

**Berhenti di sini.** Detailed Technical Design (v1.0 §15) tidak dimulai sebelum Admin mereview dan menyetujui dokumen ini. Isi TDD kelak: ERD fisik PostgreSQL; schema dan migration plan; kontrak API; struktur folder; wireframe; mapping import dan aturan rekonsiliasi; test plan; deployment design.

Menurut audit, kesiapan TDD adalah NOT READY sampai G1 sampai G4 dijawab dan G5 (workbook) tersedia. v1.1 belum mengubah penilaian itu. Keputusan melanjutkan: D-20.

------------------------------------------------------------------------

## Lampiran A. Rekonsiliasi angka (dihitung dari dokumen)

Dihitung ulang dari dokumen Knowledge dan SDD. Bukan verifikasi workbook.

| # | Cek | Hasil |
|---|---|---|
| R1 | 1.078 + 767 + 672 + 231 + 196 + 141 + 3 | 3.088 |
| R2 | 672 + 141 | 813 |
| R3 | 667 / 813 | 82,0% |
| R4 | 434 + 23 + 210; 434/667; 23/667; 210/667 | 667; 65,1%; 3,4%; 31,5% |
| R5 | 434 + 23 + 2.631 | 3.088 |
| R6 | 813 − 5 − 69 − 1; 667 / 738; 738 − 667 | 738; 90,4%; 71 |
| R7 | 37.425 × 0,9 | 33.682,5, Knowledge menulis 33.683 (pembulatan) |
| R8 | 27.500 + 6.505 + 3.420 | 37.425 (cocok total workload Done) |
| R9 | 62.011 + 83.070 + 37.600 + 10.225 + 10.105 + 4.615 | 207.626, selisih 10 dari 207.636 (U-07) |
| R10 | 98 + 43 + 27 + 13 | 181, sisa 29 dari 210 (U-06) |
| R11 | 2.783 + 249 + 44 | 3.076, selisih 12 dari 3.088 (U-10) |
| R12 | 3.088 − 667; 2.631 − 210 | 2.421; 2.421 (cocok) |

## Lampiran B. Pemetaan v1.0 ke v1.1

| v1.0 | v1.1 |
|---|---|
| §1 Introduction | §1 |
| §2 System Overview | §1.2, §3 |
| §3 Functional Design | §5.4, §6, §7, §8.3 |
| §4 Database Design | §2 |
| §5 Business Logic dan KPI | §2.8, §5 |
| §6 API | §9 |
| §7 UI/UX | §5.4, §7.6 |
| §8 Snapshot | §8 |
| §9 Security | §10 |
| §10 NFR | §10 |
| §11 Roadmap | §11 |
| §12 Acceptance | §12 |
| §13 Open Decisions | §13 |
| §14 Final Direction | §1.1, §3.3 |
| §15 Next Step | §15 |
