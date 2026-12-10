import { useState } from "react";
import { api, useApi } from "../api";
import { anomalyLabel, tr } from "../i18n";
import { Badge, Card, ErrorBox, PageHeader, Table, btn, btn2, dt, fmt } from "../ui";

export default function ImportPage() {
  const batches = useApi<any[]>("/imports");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [sel, setSel] = useState<any>(null);

  const run = async (fn: () => Promise<any>) => {
    setBusy(true);
    try { const r = await fn(); setErr(null); batches.reload(); return r; }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const upload = async () => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const b = await run(() => api("/imports", { method: "POST", form }));
    if (b) setSel(b);
  };
  const act = async (id: number, what: "confirm" | "rollback") => {
    if (what === "rollback" && !window.confirm("Rollback impor ini? Aktivitas turunan akan dihapus.")) return;
    const b = await run(() => api(`/imports/${id}/${what}`, { method: "POST" }));
    if (b) setSel(b);
  };
  const rep = sel?.report;
  return (
    <>
      <PageHeader title="Pengaturan & Impor Data" />
      <Card title="1. Unggah workbook (.xlsx)" className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" accept=".xlsx" aria-label="File workbook" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <button className={btn} disabled={!file || busy} onClick={upload}>{busy ? "Memproses…" : "Unggah & validasi"}</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">File di-stage dan divalidasi terlebih dahulu. Tidak ada data yang menjadi aktivitas sebelum Anda mengonfirmasi. Nilai asli disimpan per baris sumber.</p>
      </Card>
      <ErrorBox msg={err} />
      {sel && (
        <Card title={`2. Hasil validasi · batch #${sel.id} (${sel.status})`} className="mb-4">
          <div className="mb-3 flex flex-wrap gap-4 text-sm">
            <span>Baris: <b>{fmt(sel.total_rows)}</b></span><span>Valid: <b>{fmt(sel.valid_rows)}</b></span>
            <span>Tidak valid: <b>{fmt(rep.row_error_count)}</b></span>
            {sel.status === "confirmed" && <span>Diimpor: <b>{fmt(sel.imported_rows)}</b></span>}
          </div>
          {rep.blocking_errors.length > 0 && <div className="mb-3 rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{rep.blocking_errors.map((e: string) => <div key={e}>{tr(e)}</div>)}</div>}
          {rep.unmapped_headers.length > 0 && <p className="mb-2 text-xs text-slate-500">Header yang hanya disimpan di data sumber mentah (tidak dipetakan): {rep.unmapped_headers.length}</p>}
          <h3 className="mb-1 text-sm font-semibold">Anomali</h3>
          <ul className="mb-3 grid gap-1 text-sm md:grid-cols-2">
            {Object.entries(rep.anomalies).map(([k, v]) => <li key={k}><Badge tone="amber">{String(v)}</Badge> {anomalyLabel(k)}</li>)}
            {!Object.keys(rep.anomalies).length && <li className="text-slate-500">Tidak ada</li>}
          </ul>
          {rep.row_errors.length > 0 && (
            <details className="mb-3 text-sm"><summary className="cursor-pointer">Baris tidak valid ({rep.row_errors.length} pertama) — dilewati saat konfirmasi</summary>
              <ul className="mt-1 text-xs">{rep.row_errors.map((r: any) => <li key={r.row}>Baris {r.row}: {r.errors.map(tr).join("; ")}</li>)}</ul></details>
          )}
          {rep.reconciliation && <p className="mb-3 text-sm">Rekonsiliasi: {rep.reconciliation.imported} diimpor + {rep.reconciliation.skipped_invalid} dilewati = {rep.reconciliation.total_rows} baris sumber.</p>}
          <div className="flex gap-2">
            {sel.status === "staged" && <button className={btn} disabled={busy || rep.blocking_errors.length > 0} onClick={() => act(sel.id, "confirm")}>Konfirmasi impor</button>}
            {sel.status === "confirmed" && <button className={btn2} disabled={busy} onClick={() => act(sel.id, "rollback")}>Rollback</button>}
          </div>
        </Card>
      )}
      <Card title="Riwayat impor">
        <Table rows={batches.data || []} onRow={setSel} cols={[
          { key: "id", label: "#" }, { key: "filename", label: "File" }, { key: "status", label: "Status" },
          { key: "total_rows", label: "Baris" }, { key: "imported_rows", label: "Diimpor" }, { key: "created_at", label: "Diunggah", render: (r) => dt(r.created_at) }]} />
      </Card>
    </>
  );
}
