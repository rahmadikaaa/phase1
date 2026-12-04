# Software Design Document (SDD)

## ITSMOps Improvement Tracker

**Version:** 1.0\
**Date:** 4 December 2026\
**Status:** Proposed System Design

------------------------------------------------------------------------

## 1. Introduction

### 1.1 Purpose

ITSMOps Improvement Tracker dirancang sebagai aplikasi internal untuk
memantau pelaksanaan improvement aktivitas operasional IT.

Sistem menyediakan satu tempat untuk: - Memantau status automation yang
sudah dibangun. - Mengawasi deployment dan adoption. - Memantau
aktivitas yang belum ter-trigger. - Mengukur dampak automation terhadap
workload. - Mencatat kendala dan tindak lanjut. - Menghasilkan laporan
monitoring mingguan dan bulanan.

### 1.2 Business Context

Berdasarkan snapshot `raw_eod` tanggal 4 Desember 2026:

  Indikator               Existing data
  --------------------- ---------------
  Total aktivitas                 3.088
  Aplikasi                          114
  SOP unik                        1.423
  Automation Done                   667
  Fully Automated                   434
  Partial Automated                  23
  Not Yet Triggered                 210
  Kandidat automation               813

### 1.3 Scope

**In scope** - Import data existing. - Dashboard monitoring. -
Activity-level tracking. - Automation progress tracking. - Adoption
monitoring. - Workload impact monitoring. - Issue and follow-up
management. - Weekly dan monthly reporting. - Audit trail.

**Out of scope untuk MVP** - Membangun automation baru. - Menjalankan
automation secara langsung. - Mengakses atau mengubah job automation di
AION, Shell Script, Grafana, BMC, dan platform lain. - Mengulang
assessment seluruh 3.088 aktivitas. - Integrasi otomatis ke Confluence
atau platform automation.

Integrasi eksternal dapat dipertimbangkan pada fase selanjutnya.

------------------------------------------------------------------------

## 2. System Overview

### 2.1 System Concept

Aplikasi menggunakan model centralized administration.

Admin bertanggung jawab terhadap seluruh perubahan data operasional. Tim
atau PIC menjadi sumber informasi dan memberikan update kepada admin di
luar aplikasi pada MVP.

``` mermaid
flowchart TD
    A[Existing raw_eod dataset] --> B[Import and Validation]
    B --> C[Admin]
    C --> D[Weekly Monitoring]
    C --> E[Monthly Monitoring]
    D --> F[Management Dashboard and Reports]
    E --> F
```

### 2.2 System Architecture

Proposed architecture:

``` mermaid
flowchart TB
    A[Existing Excel / raw_eod] --> B[Import Service]
    B --> C[Validation Service]
    C --> D[(PostgreSQL)]

    D --> E[FastAPI Backend]
    E --> F[Dashboard]
    E --> G[Activity Tracker]
    E --> H[Automation Tracker]
    E --> I[Adoption Tracker]
    E --> J[Issue Management]
    E --> K[Reporting Engine]

    F --> L[React Frontend]
    G --> L
    H --> L
    I --> L
    J --> L
    K --> L

    M[Admin] --> L
```

### 2.3 Proposed Technology Stack

  Layer          Technology           Responsibility
  -------------- -------------------- ------------------------
  Frontend       React + TypeScript   User interface
  UI Framework   Tailwind CSS         Styling
  Backend        Python FastAPI       Business logic and API
  Database       PostgreSQL           Persistent storage
  ORM            SQLAlchemy           Database access
  Migration      Alembic              Schema versioning
  Charts         Chart.js             KPI visualization
  Deployment     Docker               Application packaging

------------------------------------------------------------------------

## 3. Functional Design

### 3.1 Executive Dashboard

Tujuan: memberikan gambaran kondisi keseluruhan improvement dalam satu
layar.

KPI utama:

  KPI                 Calculation
  ------------------- --------------------------------------
  Total Activities    Total inventaris aktivitas
  Automation Done     Task Status = Done
  Build Progress      Done / (Automate + To Be Automated)
  Fully Automated     Status Triggered = Fully Automated
  Partial Automated   Status Triggered = Partial Automated
  Not Yet Triggered   Status Triggered = Not Yet Triggered
  Workload Savings    Baseline workload - after workload

Dashboard menyediakan filter: - Division - Department - Application -
Team QC - Activity Type - Automation Tool - Improvement Category

### 3.2 Activity Tracker

Fungsi utama: melihat seluruh aktivitas dan kondisi terakhirnya.

  Field              Description
  ------------------ -------------------
  Activity ID        Unique identifier
  Application        Nama aplikasi
  Activity Name      Nama aktivitas
  Department         Pemilik aktivitas
  Team QC            Tim assessment
  Final Category     Kategori final
  Task Status        Status pengerjaan
  Sharing Status     Status sharing
  Triggered Status   Status adopsi
  Last Updated       Update terakhir

Fitur: - Search dan filtering. - Sorting. - Detail aktivitas. - Riwayat
perubahan. - Export Excel.

### 3.3 Automation Tracker

Fungsi: memantau automation yang sudah selesai dan yang masih berada
dalam pipeline.

Informasi utama: - Automation name / Job AO2. - Activity reference. -
Tools Automation. - Category Action. - Development PIC. - Target
completion. - Task Status. - Repository documentation. - Deployment /
sharing status.

Sistem harus membedakan antara aktivitas berstatus Done dan aktivitas
yang benar-benar sudah digunakan.

### 3.4 Adoption Tracker

Modul ini memantau apakah automation benar-benar digunakan.

  Status              Meaning
  ------------------- --------------------------------
  Fully Automated     Automation berjalan sepenuhnya
  Partial Automated   Masih ada proses manual
  Not Yet Triggered   Automation belum ter-trigger

Untuk Not Yet Triggered, sistem menyediakan informasi: - Reason. - Last
known activity. - Follow-up action. - PIC / owner. - Target follow-up. -
Current follow-up status.

Reason existing dari `raw_eod`, seperti tidak ada aktivitas sekitar tiga
bulan, aplikasi dihentikan, dan belum ada aktivitas sejak handover,
harus tetap dipertahankan.

### 3.5 Issue & Follow-up Management

Admin dapat membuat catatan tindak lanjut untuk setiap aktivitas.

  Field              Description
  ------------------ -------------------------------
  Issue ID           Unique identifier
  Activity ID        Referensi aktivitas
  Issue Title        Judul kendala
  Description        Detail kendala
  Priority           High / Medium / Low
  Follow-up Action   Tindakan selanjutnya
  Assigned PIC       Penanggung jawab
  Target Date        Batas penyelesaian
  Status             Open / In Progress / Resolved
  Resolution Notes   Catatan penyelesaian

### 3.6 Workload Analytics

Modul untuk membandingkan kondisi sebelum dan sesudah automation.

Formula existing:

``` text
Workload = Durasi × Event Per Month
Workload After = 10% × Workload
Savings = Workload - Workload After
```

Perhitungan existing menggunakan asumsi pengurangan 90% dan hanya
diterapkan untuk aktivitas Done.

Sistem harus menampilkan: - Baseline workload. - Workload after. -
Estimated savings. - Workload manual. - Workload AO. - Actual triggered
workload jika datanya valid.

Angka estimasi dan angka aktual tidak boleh dicampur.

### 3.7 Reporting

Dua jenis laporan:

**Weekly Monitoring** - Perubahan status selama minggu berjalan. -
Automation yang mengalami progress. - Aktivitas belum ter-trigger. -
Issue dan overdue follow-up. - Update dari admin.

**Monthly Monitoring** - Total progress build. - Adoption performance. -
Progress per department. - Workload reduction. - Perbandingan dengan
bulan sebelumnya. - Daftar kendala dan rekomendasi.

Laporan bulanan harus menggunakan snapshot historis, bukan hanya kondisi
terbaru database.

------------------------------------------------------------------------

## 4. Database Design

### 4.1 Database Strategy

Menggunakan relational database dengan pemisahan data baseline dan data
tracking.

Prinsip: 1. Data `raw_eod` existing dipertahankan. 2. Data tracking
disimpan terpisah. 3. Perubahan status memiliki histori. 4. Setiap
aktivitas memiliki identifier stabil. 5. Snapshot monitoring dapat
disimpan untuk kebutuhan reporting.

### 4.2 Proposed Entities

  Entity                   Purpose
  ------------------------ ---------------------------
  `activities`             Master 3.088 aktivitas
  `applications`           Master aplikasi
  `departments`            Master department
  `assessment_baselines`   Hasil assessment existing
  `automation_records`     Informasi automation
  `adoption_records`       Kondisi adoption
  `issues`                 Kendala improvement
  `follow_up_actions`      Tindak lanjut
  `status_histories`       Histori perubahan status
  `monitoring_snapshots`   Snapshot mingguan/bulanan
  `users`                  Akun admin
  `audit_logs`             Audit perubahan data

### 4.3 Proposed ERD

``` mermaid
erDiagram
    APPLICATIONS ||--o{ ACTIVITIES : contains
    DEPARTMENTS ||--o{ ACTIVITIES : owns
    ACTIVITIES ||--|| ASSESSMENT_BASELINES : has
    ACTIVITIES ||--o{ AUTOMATION_RECORDS : tracks
    ACTIVITIES ||--o{ ADOPTION_RECORDS : monitors
    ACTIVITIES ||--o{ ISSUES : has
    ISSUES ||--o{ FOLLOW_UP_ACTIONS : generates
    ACTIVITIES ||--o{ STATUS_HISTORIES : records
    USERS ||--o{ AUDIT_LOGS : creates
    USERS ||--o{ ISSUES : manages
    MONITORING_SNAPSHOTS ||--o{ STATUS_HISTORIES : captures
```

Catatan: ERD ini masih logical design. Relasi fisik dan kardinalitas
final perlu dikunci pada tahap detailed database design.

------------------------------------------------------------------------

## 5. Business Logic & KPI Rules

Bagian ini mempertahankan definisi yang sudah digunakan dalam `raw_eod`.

### 5.1 Classification Rules

Sistem menggunakan `New Improvement Category Fixed` sebagai kategori
final.

  Category            Jumlah existing
  ----------------- -----------------
  As Is                         1.078
  No Action                       767
  Automate                        672
  New Dismantled                  231
  Old Dismantled                  196
  To Be Automated                 141
  Empty / 0                         3

Kategori lama tidak boleh menjadi acuan utama dashboard.

### 5.2 Build Progress

``` text
Build Progress = Done / (Automate + To Be Automated) × 100%
```

Baseline:

``` text
667 / 813 × 100% = 82.0%
```

Sistem juga harus menyediakan indikator valid-candidate progress.
Perhitungan ini menggunakan aturan pengecualian takeout/decom yang telah
didefinisikan dalam knowledge source.

### 5.3 Adoption Progress

``` text
Adoption = Fully Automated / Done × 100%
```

Baseline:

``` text
434 / 667 × 100% = 65.1%
```

Partial Automated dan Not Yet Triggered harus ditampilkan terpisah.

### 5.4 Data Integrity Rules

-   Placeholder `777` dan `0` diperlakukan sebagai null pada kolom
    relevan.
-   Kategori final harus mengikuti kolom final.
-   Workload kosong tidak boleh otomatis dianggap nol.
-   Takeout dan Dismantled tidak boleh dimasukkan sebagai progress
    build.
-   Perubahan status tidak boleh menghapus baseline.
-   Estimated savings harus diberi label estimasi.

------------------------------------------------------------------------

## 6. API Specification

Proposed REST API menggunakan prefix `/api/v1`.

  Method   Endpoint               Function
  -------- ---------------------- ---------------------
  GET      `/dashboard/summary`   KPI overview
  GET      `/activities`          Activity listing
  GET      `/activities/{id}`     Activity detail
  GET      `/automations`         Automation listing
  PATCH    `/automations/{id}`    Update automation
  GET      `/adoption`            Adoption monitoring
  PATCH    `/adoption/{id}`       Update adoption
  GET      `/issues`              Issue listing
  POST     `/issues`              Create issue
  PATCH    `/issues/{id}`         Update issue
  GET      `/reports/weekly`      Weekly report
  GET      `/reports/monthly`     Monthly report
  POST     `/imports`             Import dataset
  GET      `/audit-logs`          Audit history

Semua endpoint yang melakukan perubahan data wajib mencatat siapa yang
melakukan perubahan dan kapan perubahan terjadi.

------------------------------------------------------------------------

## 7. UI/UX Design

### 7.1 Proposed Navigation

1.  Dashboard
2.  Activity Tracker
3.  Automation Tracker
4.  Adoption Monitoring
5.  Issue & Follow-up
6.  Workload Analytics
7.  Weekly & Monthly Reports
8.  Audit Trail
9.  Settings & Data Import

### 7.2 Dashboard Layout

KPI cards: - Total Activities: 3.088 - Automation Done: 667 - Build
Progress: 82% - Fully Automated / Done: 65.1%

Adoption distribution: - Fully Automated: 434 - Partial Automated: 23 -
Not Yet Triggered: 210

Angka di atas adalah baseline dari sumber, bukan live system data.

------------------------------------------------------------------------

## 8. Monitoring & Snapshot Strategy

Karena monitoring dilakukan weekly dan monthly, sistem tidak cukup hanya
menyimpan status terbaru.

### 8.1 Weekly Snapshot

Setiap akhir minggu, sistem menyimpan: - Total automation Done. - Build
progress. - Adoption distribution. - Open issues. - Overdue
follow-ups. - Workload metrics.

### 8.2 Monthly Snapshot

Setiap akhir bulan, sistem menyimpan: - Monthly KPI. - Department
performance. - Adoption performance. - Workload savings. - Perubahan
dibandingkan bulan sebelumnya.

### 8.3 Historical Comparison

Contoh format laporan (angka ilustratif, bukan data historis
terverifikasi):

  KPI                   November   December
  ------------------- ---------- ----------
  Automation Done            650        667
  Fully Automated            420        434
  Partial Automated           20         23
  Not Yet Triggered          210        210

------------------------------------------------------------------------

## 9. Security & Access Control

MVP menggunakan centralized admin access.

  Permission         Admin
  ------------------ -------
  View Dashboard     Yes
  View Activities    Yes
  Update Tracking    Yes
  Manage Issues      Yes
  Import Dataset     Yes
  Generate Reports   Yes
  View Audit Trail   Yes
  Manage Users       Yes

Persyaratan: - Authentication. - Password hashing. - Role-based access
control untuk ekspansi pengguna. - Audit log untuk setiap perubahan. -
Validasi file import. - Database backup. - Proteksi endpoint API.

------------------------------------------------------------------------

## 10. Non-Functional Requirements

  -----------------------------------------------------------------------
  Area                                Requirement
  ----------------------------------- -----------------------------------
  Performance                         Dashboard target response di bawah
                                      3 detik untuk beban normal

  Scalability                         Mendukung pertumbuhan aktivitas dan
                                      histori

  Reliability                         Data tracking tidak hilang saat
                                      import

  Maintainability                     Modular backend dan frontend

  Security                            Authenticated access

  Auditability                        Perubahan status dapat ditelusuri

  Usability                           Search, filter, pagination

  Data Integrity                      Baseline terpisah dari operational
                                      tracking
  -----------------------------------------------------------------------

Target performance perlu diuji dan bukan hasil pengukuran aktual.

------------------------------------------------------------------------

## 11. Implementation Roadmap

### Phase 1 --- Foundation & Data Import

-   Database schema.
-   Import `raw_eod`.
-   Data validation.
-   Baseline preservation.
-   Master activity listing.

### Phase 2 --- Dashboard & Activity Tracker

-   Executive dashboard.
-   KPI calculation.
-   Activity search and filtering.
-   Activity detail.

### Phase 3 --- Automation & Adoption Tracker

-   Automation tracking.
-   Adoption status.
-   Reason monitoring.
-   PIC and target follow-up.

### Phase 4 --- Issue Management

-   Issue registration.
-   Follow-up management.
-   Overdue detection.
-   Status history.

### Phase 5 --- Reporting & Analytics

-   Weekly snapshots.
-   Monthly snapshots.
-   Department comparison.
-   Workload analytics.
-   Excel export.

### Phase 6 --- Testing & Deployment

-   Functional testing.
-   Data reconciliation.
-   Security testing.
-   User acceptance testing.
-   Production deployment.

------------------------------------------------------------------------

## 12. Acceptance Criteria

MVP dinyatakan siap ketika:

-   [ ] Seluruh 3.088 aktivitas dapat diimport dan direkonsiliasi.
-   [ ] Hasil klasifikasi final tetap sama dengan sumber.
-   [ ] Dashboard menampilkan KPI sesuai definisi.
-   [ ] Admin dapat memperbarui status tracking.
-   [ ] Histori perubahan dapat ditelusuri.
-   [ ] Issue dan follow-up dapat dikelola.
-   [ ] Weekly dan monthly snapshot dapat dibuat.
-   [ ] Laporan dapat diekspor.
-   [ ] Workload savings dapat dibedakan antara estimasi dan aktual.

------------------------------------------------------------------------

## 13. Open Design Decisions

  No.   Keputusan        Rekomendasi awal
  ----- ---------------- -------------------------
  1     Update tracker   Admin manual
  2     PIC management   Master PIC
  3     Snapshot         Weekly dan monthly
  4     Baseline data    Immutable
  5     Import           Excel dengan validation
  6     Deployment       Internal environment
  7     User access      Admin-only MVP

Lokasi deployment dan infrastruktur internal masih perlu dikonfirmasi.

------------------------------------------------------------------------

## 14. Final Design Direction

**ITSMOps Improvement Tracker** adalah centralized monitoring platform
for IT operational improvement and automation adoption.

Fokus sistem: - Track what has been completed. - Monitor what is
actually running. - Identify what is not yet adopted. - Manage
outstanding issues. - Measure operational impact. - Report progress
consistently.

### Recommendation

Jangan terlalu cepat memasukkan AI ke MVP. Fondasi yang lebih penting
adalah akurasi tracking, konsistensi KPI, histori perubahan, dan
kemampuan membandingkan performa antarperiode.

Dengan begitu, sistem ini bisa menjadi alat monitoring manajemen yang
bisa dipercaya, bukan sekadar dashboard visual dari Excel.

------------------------------------------------------------------------

## 15. Next Step: Detailed Technical Design

Turunkan SDD ini menjadi Detailed Technical Design yang berisi: - ERD
fisik PostgreSQL. - Database schema dan migration plan. - API contract
dan request/response examples. - Struktur folder backend dan frontend. -
Wireframe setiap halaman. - Import mapping dan data reconciliation
rules. - Test plan dan deployment design.

Dokumen tersebut akan menjadi blueprint implementasi untuk developer.
