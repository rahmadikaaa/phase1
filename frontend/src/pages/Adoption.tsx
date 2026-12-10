import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filters, api, qs, useApi } from "../api";
import { Drawer, ErrorBox, Field, FilterBar, Kpi, PageHeader, Pager, StatusBadge, Table, adoptLabel, btn, btn2, fmt, idLabel, input, pctf, useSort } from "../ui";

const TRIG = ["", "Fully Automated", "Partial Automated", "Not Yet Triggered"];

function EditAdoption({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState({
    triggered_status: row.triggered_status || "", reason: row.reason || "", last_known_activity: row.last_known_activity || "",
    followup_action: row.followup_action || "", owner: row.owner || "", target_followup: row.target_followup || "",
    followup_status: row.followup_status || "", actual_triggered_workload: row.actual_triggered_workload ?? "",
    actual_validated: !!row.actual_validated,
  });
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string, x: any) => setV({ ...v, [k]: x });
  const save = async () => {
    try {
      const body: any = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === "" ? null : x]));
      if (body.actual_triggered_workload !== null) body.actual_triggered_workload = Number(body.actual_triggered_workload);
      await api(`/adoption/${row.id}`, { method: "PATCH", body });
      onSaved(); onClose();
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <Drawer title={`${idLabel(row.id)} · ${row.activity_name}`} onClose={onClose}>
      <ErrorBox msg={err} />
      <div className="grid gap-3">
        <Field label="Status Adopsi (terpicu)"><select className={input} value={v.triggered_status} onChange={(e) => set("triggered_status", e.target.value)}>
          {TRIG.map((t) => <option key={t} value={t}>{t ? adoptLabel(t) : "(kosong)"}</option>)}</select></Field>
        <Field label="Alasan"><textarea className={input} rows={2} value={v.reason} onChange={(e) => set("reason", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Aktivitas terakhir diketahui"><input type="date" className={input} value={v.last_known_activity} onChange={(e) => set("last_known_activity", e.target.value)} /></Field>
          <Field label="Target tindak lanjut"><input type="date" className={input} value={v.target_followup} onChange={(e) => set("target_followup", e.target.value)} /></Field>
          <Field label="PIC / owner"><input className={input} value={v.owner} onChange={(e) => set("owner", e.target.value)} /></Field>
          <Field label="Status tindak lanjut"><select className={input} value={v.followup_status} onChange={(e) => set("followup_status", e.target.value)}>
            {["", "Open", "In Progress", "Done"].map((t) => <option key={t} value={t}>{t || "(kosong)"}</option>)}</select></Field>
        </div>
        <Field label="Aksi tindak lanjut"><textarea className={input} rows={2} value={v.followup_action} onChange={(e) => set("followup_action", e.target.value)} /></Field>
        <div className="rounded-md border border-slate-200 p-3">
          <div className="mb-2 text-xs text-slate-500">Sumber “Workload AO Tertrigger”: {row.workload_ao_triggered_source ?? "–"} (tidak tepercaya, dikecualikan sampai divalidasi)</div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Beban kerja terpicu aktual tervalidasi (menit/bulan)"><input type="number" min={0} className={input} value={v.actual_triggered_workload} onChange={(e) => set("actual_triggered_workload", e.target.value)} /></Field>
            <label className="flex items-end gap-2 pb-1 text-sm"><input type="checkbox" checked={v.actual_validated} onChange={(e) => set("actual_validated", e.target.checked)} />Tervalidasi</label>
          </div>
        </div>
        <div className="flex gap-2"><button className={btn} onClick={save}>Simpan</button><button className={btn2} onClick={onClose}>Batal</button></div>
      </div>
    </Drawer>
  );
}

export default function Adoption() {
  const [f, setF] = useState<Filters>({});
  const [q, setQ] = useState("");
  const [params] = useSearchParams();
  const initTrig = params.get("triggered_status") || "";
  const [trig, setTrig] = useState(TRIG.includes(initTrig) ? initTrig : "");
  const [page, setPage] = useState(1);
  const [sort, toggle] = useSort("id");
  const [sel, setSel] = useState<any>(null);
  const { data, error, reload } = useApi<any>(`/adoption${qs({ ...f, q, triggered_status: trig, sort: sort.key, order: sort.order, page })}`);
  const summary = useApi<any>(`/dashboard/summary${qs(f)}`).data;
  const reset = (fn: () => void) => { fn(); setPage(1); };
  return (
    <>
      <PageHeader title="Pemantauan Adopsi" />
      {summary?.has_data && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Tingkat Adopsi" value={pctf(summary.adoption.adoption_pct)} tone="green" />
          <Kpi label="Otomatis Penuh" value={fmt(summary.adoption.fully_automated)} tone="green" />
          <Kpi label="Otomatis Sebagian" value={fmt(summary.adoption.partial_automated)} tone="amber" />
          <Kpi label="Belum Terpicu" value={fmt(summary.adoption.not_yet_triggered)} tone="red" />
        </div>
      )}
      <FilterBar value={f} onChange={(x) => reset(() => setF(x))}>
        <label className="text-xs text-slate-500">Cari<input className={input} value={q} onChange={(e) => reset(() => setQ(e.target.value))} /></label>
        <label className="text-xs text-slate-500">Status terpicu
          <select className={input} value={trig} onChange={(e) => reset(() => setTrig(e.target.value))}>{TRIG.map((t) => <option key={t} value={t}>{t ? adoptLabel(t) : "Semua"}</option>)}</select></label>
      </FilterBar>
      <ErrorBox msg={error} />
      <Table rows={data?.items || []} sort={sort} onSort={toggle} onRow={setSel} cols={[
        { key: "id", label: "Aktivitas", render: (r) => idLabel(r.id) },
        { key: "activity_name", label: "Nama aktivitas", className: "max-w-xs truncate" },
        { key: "application", label: "Aplikasi" },
        { key: "triggered_status", label: "Adopsi", render: (r) => <StatusBadge v={r.triggered_status} /> },
        { key: "reason", label: "Alasan", className: "max-w-xs truncate" },
        { key: "last_known_activity", label: "Aktivitas terakhir" },
        { key: "owner", label: "Penanggung jawab" },
        { key: "target_followup", label: "Target tindak lanjut" },
        { key: "followup_status", label: "Tindak lanjut", render: (r) => <StatusBadge v={r.followup_status} /> },
      ]} />
      <Pager page={page} size={50} total={data?.total || 0} onPage={setPage} />
      {sel && <EditAdoption row={sel} onClose={() => setSel(null)} onSaved={reload} />}
    </>
  );
}
