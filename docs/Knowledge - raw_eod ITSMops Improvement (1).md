# Knowledge: raw\_eod (ITSMops Improvement)

Sumber: raw\_eod.xlsx (Sheet1) · snapshot per 4 Des 2026 · 3.088 baris × 68 kolom

## 1. Gambaran Data

raw\_eod adalah **inventaris aktivitas operasional IT (runbook Confluence ITOpsRunbook)** yang di-assess untuk diautomasi. Satu baris = satu aktivitas operasional pada satu aplikasi (kolom `Number Activity` selalu 1, jadi jumlah baris = jumlah aktivitas).

| Dimensi | Nilai |
| --- | --- |
| Total aktivitas | 3.088 |
| Aplikasi (APPS) | 114 |
| SOP unik | 1.423 |
| Divisi | IT CFB 2.151 · IT BITE 937 |
| Dept | PFIP 1.066 · ITCTDPS 823 · CSOM 631 · ByU IoT 262 · IPTV 188 · ITPTO 118 |
| Tipe aktivitas | Service Request 775 · Housekeeping 629 · Incident Handling 604 · Monitoring and Alerting 474 · Complaint Handling 315 · Daily Activity 179 · Audit Compliance 63 · Change Management 49 |
| Total workload manual (baseline) | 207.636 menit/bulan (≈ 3.461 jam/bulan) |

Alur besarnya: **Inventaris aktivitas (INPUT) → Assessment & klasifikasi → Build automation → Share/deploy → Dipakai/ter-trigger (OUTPUT & PROGRESS)**.

## 2. INPUT

Input = data yang diisi/dikumpulkan sebelum dan saat assessment. Ada 4 kelompok.

### 2.1 Identitas & konteks aktivitas

| Kolom | Isi / aturan |
| --- | --- |
| DIV, DEPT, APPS | Pemilik aktivitas. Kunci filter utama. |
| APP PRIORITY | Mission Critical 1.364 · Business Important 812 · Business Critical 781 · Business Support 89 · No Priority 42 |
| CONCAT | `APPS - ACTIVITY NAME` (key manual; 2 nilai duplikat: Office 365 Enable Remote Mailbox, Sienna Republish Outline Agreement) |
| TYPE ACTIVITY, ACTIVITY NAME, SOP Name, Link Confluence | Jenis, nama, SOP, dan link runbook |
| FMC/Mobile | Mobile 2.783 · FMC 249 · Mobile & FMC 44 |
| Team QC | Penanggung jawab assessment/QC per tim (A/B - Dwi, C/D/E - Jajang, B-Corp Apriyanto, Tim FMC - Alfian) |
| PoV Operation | Ops Activity 1.388 · Workaround 1.700 |

### 2.2 Baseline beban kerja (sebelum automation)

| Kolom | Arti |
| --- | --- |
| Durasi (Menit) | Waktu sekali eksekusi manual |
| Event Per Month | Frekuensi per bulan |
| **Workload** | `Durasi × Event Per Month` (menit/bulan). Cocok di 98,8% baris; 38 baris kosong/tidak cocok |
| AO/Manual | Kondisi awal: Manual 2.243 · AO 836 |

### 2.3 Hasil assessment (keputusan improvement)

| Kolom | Arti |
| --- | --- |
| Improvement Category / Improvement Category2 | Versi awal klasifikasi (Automate / No Action / Decom → As Is / Old Automation / New Automation / Dismantled) |
| Category Action | Jenis automation yang dituju: Smart Healing, Auto Monitoring, Self Service Request, Auto Housekeeping, Health Check, Auto Restart |
| Technology / Technology2, Tools | Teknologi usulan (AION, Shell Script, BMC, CICD, Ansible) |
| Flag | Automate 478 · AI Adoption 413 · (777 = tidak relevan) |
| Effort, Priority | Effort: Low 350 · Medium 379 · Complex 163. Priority: High 362 · Medium 59 · Low 2.621 |
| Additional Notes, Reason | Alasan/catatan (mis. Cron already exist, Alert already exist, Under assessment, As Is - GUI) |
| Administrasi / Administrasi2 | Y = aktivitas administratif (649 baris) |

### 2.4 Rencana & eksekusi

| Kolom | Arti |
| --- | --- |
| New Target / New Target Week | Bulan/minggu target selesai (Jun–Sep) |
| Target Deployment | Kosong semua (belum dipakai) |
| Dev, QC, QA | Hanya 108 baris terisi (Dev: Dhika 100). QA kosong semua |
| Adhoc/Regular | Diisi untuk aktivitas yang sudah dikerjakan (Adhoc 382 · Regular 285) |

## 3. OUTPUT

Output = hasil akhir yang dihitung/dihasilkan dari input.

### 3.1 Output klasifikasi final (kolom utama: `New Improvement Category Fixed`)

| Kategori | Jumlah | % | Workload (mnt/bln) | Arti |
| --- | --- | --- | --- | --- |
| As Is | 1.078 | 34,9% | 62.011 | Tetap manual/GUI, tidak diautomasi |
| No Action | 767 | 24,8% | 83.070 | Sudah otomatis atau tidak perlu aksi (cron/alert sudah ada) |
| Automate | 672 | 21,8% | 37.600 | Sudah/target diautomasi (hasil build) |
| New Dismantled | 231 | 7,5% | 10.225 | Aktivitas hilang karena app di-dismantle (baru) |
| Old Dismantled | 196 | 6,3% | 10.105 | Dismantled periode sebelumnya (Task Status = Takeout) |
| To Be Automated | 141 | 4,6% | 4.615 | Kandidat automation, masih pipeline |
| Kosong / 0 | 3 | 0,1% | – | Perlu dilengkapi |

### 3.2 Output automation (deliverable)

| Kolom | Arti |
| --- | --- |
| Tools Automation | Tool yang dipakai. Untuk 667 yang Done: AION 323 · Shell Script 244 · Grafana 65 · BMC 18 · DSC 8 · CICD 5 · AO 2 |
| Job AO2 | Nama job/use case automation (mis. MSight Auto Monitoring 101, Outsystem Auto Housekeeping 100, SMS Gateway Self Healing 85, Offdeck Self Healing 39, IPTV Health Check 27) |
| Category Action (Done) | Smart Healing 199 · Auto Monitoring 190 · Self Service Request 120 · Auto Housekeeping 112 · Health Check 37 · Auto Restart 9 |
| AO/Manual (New) | Kondisi sesudah: AO 1.466 · Manual 1.622 |
| Repo, Doc | Kelengkapan artefak: Repo = Y 46 · Doc = Y 188 |

### 3.3 Output dampak workload

| Kolom | Arti |
| --- | --- |
| Durasi after | Selalu **10% × Durasi** (asumsi flat) |
| Workload after | `Durasi after × Event Per Month` |
| Workload AO After / Workload Manual After | Pecahan workload sesudah automation (AO vs sisa manual) |
| Workload Manual Triggered, Total Workload Manual yang Tertrigger | Workload manual yang benar-benar tergantikan saat automation ter-trigger |

Estimasi penghematan dari 667 aktivitas Done: workload 37.425 → 3.743 menit/bulan, **hemat ≈ 33.683 menit/bulan (≈ 561 jam/bulan)**. Ini angka estimasi karena memakai asumsi pengurangan 90%.

## 4. PROGRESS

Progress diukur lewat 4 tahap. Tiap tahap punya kolom penanda sendiri.

| Tahap | Kolom penanda | Nilai |
| --- | --- | --- |
| 1. Assessment | New Improvement Category Fixed, Current Status | 3.085 dari 3.088 sudah terklasifikasi (99,9%). 51 baris masih `Assessment` |
| 2. Build | Task Status = Done, Current Status = Completed | 667 selesai |
| 3. Share/Deploy | Status Sharing = Done, Status Sharing Done = 1 | 667 (identik dengan Done) |
| 4. Adopsi | Status Triggered | Fully Automated 434 · Partial 23 · Not Yet Triggered 2.631 (untuk baris Done: lihat 4.2) |

### 4.1 Progress build automation

- Kandidat automation = Automate (672) + To Be Automated (141) = **813**
- Done = **667** → **82,0%** dari 813
- Kandidat valid (di luar yang di-takeout PIC/Decom) = 813 − 5 − 69 − 1 = 738 → **90,4% selesai**
- Masih terbuka (To Be Automated tanpa Task Status): **71**, di antaranya 5 berstatus Assessment
- Task Status lain: Confirmed Takeout by PIC 217 · Takeout 196 · Decom - Still valid 43

Progress per Dept (Done / kandidat automation):

| Dept | Done | Kandidat | % |
| --- | --- | --- | --- |
| ITPTO | 104 | 104 | 100% |
| ByU IoT | 22 | 30 | 73% |
| CSOM | 67 | 79 | 85% |
| ITCTDPS | 238 | 294 | 81% |
| PFIP | 198 | 228 | 87% |
| IPTV | 38 | 78 | 49% |
| **Total** | **667** | **813** | **82%** |

Progress vs target bulan (`New Target`, total 877 aktivitas bertarget):

| Target | Jumlah | Done | Takeout | Terbuka |
| --- | --- | --- | --- | --- |
| Jun | 121 | 44 | 77 | 0 |
| Jul | 189 | 160 | 29 | 0 |
| Aug | 346 | 284 | 62 | 0 |
| Sep | 221 | 171 | 49 | 1 |

Total Done dalam target 659 (75,1%), takeout 217 (24,7%). 8 Done lainnya tidak punya target bulan.

### 4.2 Progress adopsi (apakah automation benar-benar jalan)

Untuk 667 baris Done:

| Status Triggered | Jumlah | % | Workload (mnt/bln) |
| --- | --- | --- | --- |
| Fully Automated | 434 | 65,1% | 27.500 |
| Partial Automated | 23 | 3,4% | 6.505 |
| Not Yet Triggered | 210 | 31,5% | 3.420 |

Alasan Not Yet Triggered (kolom Category Notes Status Triggered): tidak ada aktivitas \~3 bulan (98), app dihentikan (43), tidak ada aktivitas sejak handover (27), aktif < 1 bulan dan perlu validasi (13).

### 4.3 Pergeseran AO vs Manual

AO naik dari 836 (27,1%) ke 1.466 (47,5%), selisih +630 aktivitas.

## 5. Definisi KPI (supaya bisa dihitung ulang)

- **Workload** = Durasi (Menit) × Event Per Month
- **Workload after** = 10% × Workload
- **Hemat workload** = Workload − Workload after, hanya untuk Task Status = Done
- **% Build** = Done ÷ (Automate + To Be Automated)
- **% Adopsi** = Fully Automated ÷ Done
- **% AO** = AO/Manual (New) = AO ÷ total baris
- **Status final aktivitas**: gunakan `New Improvement Category Fixed` (bukan Improvement Category / Category2, itu versi lama)
- Takeout/Dismantled **tidak dihitung** sebagai pembilang maupun penyebut progress build (di pembilang valid)

## 6. Catatan Kualitas Data

1. **Placeholder 777 dan 0** dipakai sebagai "kosong" di Flag, Effort, Tools, Category Action, New Target, dll. Wajib di-treat sebagai null.
2. **Penulisan tidak konsisten**: `Shell script` vs `Shell Script`, `Aion` vs `AION`, `AI Adopt` vs `AI Adoption`, `Confirmed takeout by PIC` vs `Confirmed Takeout by PIC`, `take Out` vs `Take Out`, `Status` kolom 65 NaN.
3. **Workload AO Tertrigger** punya outlier ekstrem (maks 7.889.400, total 38 juta). Tidak bisa dipercaya sebelum divalidasi.
4. **Kolom kosong total**: Target Deployment, QA, Module AO, Notes AO Tertrigger. Jangan dipakai untuk progress.
5. **Dev/QC** hanya 108 baris, jadi tidak mewakili seluruh pekerjaan 667 Done.
6. **Tools Automation = Not Automate** pada 2 baris Done, dan 5 baris Automate belum Done karena takeout. Perlu dicek.
7. 38 baris tanpa Workload, 9 baris tanpa AO/Manual, 3 baris tanpa kategori final.
8. 2 CONCAT duplikat (4 baris).

## 7. Contoh Pertanyaan yang Bisa Dijawab dari Data Ini

- Berapa % automation selesai per dept / per Team QC / per app?
- Berapa jam kerja manual yang sudah dihemat bulan ini?
- Aktivitas apa yang masih To Be Automated dan di tim mana?
- Automation mana yang sudah jadi tapi belum ter-trigger, dan kenapa?
- Tool apa yang paling banyak dipakai untuk automation?
- Berapa aktivitas yang realisasinya meleset dari target bulan?
