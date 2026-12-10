// Display-only Bahasa Indonesia helpers. API contracts, enum values and database values are never altered:
// backend messages are translated here at render time and fall back to the original text when unknown.
const EXACT: Record<string, string> = {
  "Only .xlsx files are accepted": "Hanya file .xlsx yang diterima",
  "File too large": "Ukuran file terlalu besar",
  "File is not a readable .xlsx workbook": "File bukan workbook .xlsx yang dapat dibaca",
  "Workbook is empty": "Workbook kosong",
  "No data rows found": "Tidak ada baris data",
  "Import batch not found": "Batch impor tidak ditemukan",
  "Batch has blocking errors": "Batch memiliki error yang memblokir konfirmasi",
  "Another batch is already confirmed. Roll it back first.": "Batch lain sudah dikonfirmasi. Lakukan rollback terlebih dahulu.",
  "Only confirmed batches can be rolled back": "Hanya batch yang sudah dikonfirmasi yang dapat di-rollback",
  "Rollback blocked: tracking changes (issues or status history) exist for this batch":
    "Rollback diblokir: terdapat perubahan tracking (isu atau riwayat status) pada batch ini",
  "Issue not found": "Isu tidak ditemukan",
  "Follow-up not found": "Tindak lanjut tidak ditemukan",
  "Automation record not found": "Data Automation tidak ditemukan",
  "Adoption record not found": "Data Adoption tidak ditemukan",
  "Activity not found": "Aktivitas tidak ditemukan",
  "Monthly snapshot not found": "Snapshot bulanan tidak ditemukan",
  "activity_id does not exist": "activity_id tidak ditemukan",
  "title cannot be null": "Judul tidak boleh kosong",
  "resolution_notes required to resolve an issue": "Catatan penyelesaian wajib diisi untuk menyelesaikan isu",
  "A validated actual requires actual_triggered_workload": "Nilai aktual tervalidasi memerlukan beban kerja aktual (actual_triggered_workload)",
  "No imported data to snapshot": "Tidak ada data impor untuk dibuat snapshot",
  "No monthly snapshot yet. Create one to generate a monthly report.": "Belum ada snapshot bulanan. Buat snapshot untuk menghasilkan laporan bulanan.",
  "Provisional: takeout/decom exclusion rule not yet verified against source.":
    "Provisional: aturan pengecualian takeout/decom belum diverifikasi terhadap data sumber.",
  "estimated_savings is an estimate (flat 90% reduction), not validated actual savings.":
    "estimated_savings adalah estimasi (pengurangan tetap 90%), bukan penghematan aktual yang tervalidasi.",
  "APPS is empty": "Kolom APPS kosong",
  "ACTIVITY NAME is empty": "Kolom ACTIVITY NAME kosong",
  "Field required": "Wajib diisi",
  "Input should be a valid integer": "Harus berupa bilangan bulat yang valid",
  "Input should be a valid number": "Harus berupa angka yang valid",
  "Input should be a valid string": "Harus berupa teks yang valid",
  "Input should be a valid date or datetime, invalid character in year": "Tanggal tidak valid",
  "Input should be a valid boolean": "Harus berupa nilai benar/salah yang valid",
};
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Missing required headers: ([\s\S]*)$/, (m) => `Header wajib tidak ditemukan: ${m[1]}`],
  [/^Duplicate headers: ([\s\S]*)$/, (m) => `Header duplikat: ${m[1]}`],
  [/^Batch is (.+), only staged batches can be confirmed$/, (m) => `Status batch ${m[1]}; hanya batch berstatus staged yang dapat dikonfirmasi`],
  [/^Request failed \((\d+)\)$/, (m) => `Permintaan gagal (${m[1]})`],
];
export function tr(msg: string | null | undefined): string {
  if (!msg) return "";
  if (EXACT[msg]) return EXACT[msg];
  for (const [re, f] of PATTERNS) {
    const m = msg.match(re);
    if (m) return f(m);
  }
  return msg;
}
const ANOMALY: Record<string, string> = {
  missing_final_category: "Kategori final (New Improvement Category Fixed) kosong",
  duplicate_concat_rows: "Baris dengan CONCAT duplikat",
  triggered_workload_outlier: "Outlier Workload AO Tertrigger (belum tervalidasi, dikecualikan dari total)",
};
export function anomalyLabel(key: string): string {
  if (ANOMALY[key]) return ANOMALY[key];
  const [kind, field] = key.split(":");
  if (kind === "placeholder_null" && field) return `Nilai placeholder (777/0) dibaca sebagai null: ${field}`;
  return key;
}
// Reason labels for the Not Yet Triggered breakdown, keyed by the stable bucket code returned by the API.
export const NYT_REASON_LABEL: Record<string, string> = {
  no_activity_3m: "Tidak ada aktivitas sekitar 3 bulan",
  app_discontinued: "Aplikasi dihentikan",
  no_activity_handover: "Tidak ada aktivitas sejak serah terima",
  active_lt_1m: "Aktif kurang dari 1 bulan, menunggu validasi",
  not_recorded: "Alasan tidak tercatat",
};
