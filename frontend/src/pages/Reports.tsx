import { useState } from "react";
import { api, useApi } from "../api";
import { tr } from "../i18n";
import { Card, Empty, ErrorBox, Kpi, PageHeader, StatusBadge, Table, btn, btn2, dt, fmt, idLabel, input, pctf } from "../ui";

function Weekly() {
  const [days, setDays] = useState(7);
  const { data: w, error } = useApi<any>(`/reports/weekly?days=${days}`);
  return (
    <div className="space-y-4">
      <label className="block max-w-[10rem] text-xs text-slate-500">Periode (hari)<input type="number" min={1} max={90} className={input} value={days} onChange={(e) => setDays(Number(e.target.value) || 7)} /></label>
      <ErrorBox msg={error} />
      {w && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Perubahan status" value={w.status_changes.length} />
            <Kpi label="Baru Done" value={w.newly_done.length} tone="green" />
            <Kpi label="Belum Terpicu" value={w.not_yet_triggered_count} tone="red" />
            <Kpi label="Isu terlambat" value={w.overdue_issues.length} tone="red" />
          </div>
          <Card title="Perubahan status">
            <Table rows={w.status_changes.map((c: any, i: number) => ({ ...c, id: i }))} cols={[
              { key: "at", label: "Waktu", render: (r) => dt(r.at) }, { key: "activity_id", label: "Aktivitas", render: (r) => idLabel(r.activity_id) },
              { key: "activity_name", label: "Nama" }, { key: "field", label: "Field" }, { key: "old", label: "Dari" }, { key: "new", label: "Menjadi" }, { key: "actor", label: "Oleh" }]} />
          </Card>
          <Card title="Isu terbuka">
            <Table rows={w.open_issues} cols={[{ key: "id", label: "#" }, { key: "title", label: "Judul" }, { key: "priority", label: "Prioritas", render: (r) => <StatusBadge v={r.priority} /> },
              { key: "status", label: "Status", render: (r) => <StatusBadge v={r.status} /> }, { key: "target_date", label: "Target" }]} />
          </Card>
          <Card title={`Aktivitas Belum Terpicu (menampilkan ${w.not_yet_triggered.length} dari ${w.not_yet_triggered_count})`}>
            <Table rows={w.not_yet_triggered.map((r: any) => ({ ...r, id: r.activity_id }))} cols={[{ key: "activity_id", label: "Aktivitas", render: (r) => idLabel(r.activity_id) },
              { key: "application", label: "Aplikasi" }, { key: "activity_name", label: "Nama" }, { key: "reason", label: "Alasan" }, { key: "owner", label: "Penanggung jawab" }]} />
          </Card>
        </>
      )}
    </div>
  );
}

function Monthly() {
  const snaps = useApi<any[]>("/reports/snapshots?kind=monthly");
  const [sid, setSid] = useState("");
  const { data: m, error, reload } = useApi<any>(`/reports/monthly${sid ? `?snapshot_id=${sid}` : ""}`);
  const [err, setErr] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const create = async () => {
    try { await api("/reports/snapshots", { method: "POST", body: { kind: "monthly", label: label || null } }); setLabel(""); setErr(null); snaps.reload(); reload(); }
    catch (e: any) { setErr(e.message); }
  };
  const s = m?.snapshot?.data?.summary;
  const cmp = m?.comparison;
  const D = ({ k, pct }: { k: string; pct?: boolean }) => (cmp && cmp[k] !== null ? <span className="text-xs text-slate-500">{cmp[k] >= 0 ? "+" : ""}{cmp[k]}{pct ? " poin" : ""} vs sebelumnya</span> : null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-500">Snapshot<select className={input} value={sid} onChange={(e) => setSid(e.target.value)}>
          <option value="">Terbaru</option>{(snaps.data || []).map((x) => <option key={x.id} value={x.id}>{x.label || `#${x.id}`} · {dt(x.created_at)}</option>)}</select></label>
        <label className="text-xs text-slate-500">Label snapshot baru<input className={input} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="mis. 2026-12" /></label>
        <button className={btn} onClick={create}>Buat snapshot bulanan</button>
      </div>
      <ErrorBox msg={error || err} />
      {m && !m.snapshot && <Empty>{tr(m.message)}</Empty>}
      {s && (
        <>
          <p className="text-xs text-slate-500">Sumber: snapshot immutable “{m.snapshot.label || m.snapshot.id}” dibuat {dt(m.snapshot.created_at)} oleh {m.snapshot.created_by}. {tr(m.estimate_note)}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Aktivitas Selesai Otomasi" value={fmt(s.automation_done)} sub={<D k="automation_done" /> as any} />
            <Kpi label="Progres build" value={pctf(s.build_progress)} sub={<D k="build_progress" pct /> as any} tone="green" />
            <Kpi label="Otomatis Penuh" value={fmt(s.adoption.fully_automated)} sub={<D k="fully_automated" /> as any} tone="green" />
            <Kpi label="Estimasi Penghematan (menit/bulan)" value={fmt(s.workload.estimated_savings)} sub={<D k="estimated_savings" /> as any} tone="indigo" />
          </div>
          <Card title="Progres per departemen">
            <Table rows={m.snapshot.data.by_dept.map((d: any) => ({ ...d, id: d.name }))} cols={[{ key: "name", label: "Dept" }, { key: "done", label: "Done" }, { key: "candidates", label: "Kandidat" },
              { key: "build_progress", label: "Build", render: (r) => pctf(r.build_progress) }, { key: "adoption_pct", label: "Adopsi", render: (r) => pctf(r.adoption_pct) }]} />
          </Card>
          <Card title="Isu terbuka (saat ini)">
            <Table rows={m.open_issues} cols={[{ key: "id", label: "#" }, { key: "title", label: "Judul" }, { key: "priority", label: "Prioritas", render: (r) => <StatusBadge v={r.priority} /> },
              { key: "followup_action", label: "Rekomendasi / tindak lanjut" }, { key: "target_date", label: "Target" }]} />
          </Card>
        </>
      )}
    </div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState<"weekly" | "monthly">("weekly");
  const [, force] = useState(0);
  return (
    <>
      <PageHeader title="Laporan Mingguan & Bulanan">
        <button className={btn2} onClick={() => window.print()}>Cetak / PDF</button>
        <button className={tab === "weekly" ? btn : btn2} onClick={() => { setTab("weekly"); force((x) => x + 1); }}>Mingguan</button>
        <button className={tab === "monthly" ? btn : btn2} onClick={() => setTab("monthly")}>Bulanan</button>
      </PageHeader>
      {tab === "weekly" ? <Weekly /> : <Monthly />}
    </>
  );
}
