import { useState } from "react";
import { Filters, api, qs, useApi } from "../api";
import { Card, Drawer, ErrorBox, FilterBar, PageHeader, Pager, StatusBadge, Table, btn, btn2, dt, fmt, idLabel, input, useSort, Field } from "../ui";

export function ActivityDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, error, reload } = useApi<any>(`/activities/${id}`);
  const [title, setTitle] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = async () => {
    try {
      await api("/issues", { method: "POST", body: { activity_id: id, title } });
      setTitle(""); setErr(null); reload();
    } catch (e: any) { setErr(e.message); }
  };
  const a = data?.activity;
  return (
    <Drawer title={`${idLabel(id)} ${a ? "· " + a.activity_name : ""}`} onClose={onClose}>
      <ErrorBox msg={error} />
      {a && (
        <div className="space-y-4 text-sm">
          <Card title="Tracking saat ini">
            <dl className="grid grid-cols-2 gap-2">
              <dt className="text-slate-500">Aplikasi</dt><dd>{a.application}</dd>
              <dt className="text-slate-500">Departemen / Team QC</dt><dd>{a.dept} / {a.team_qc || "–"}</dd>
              <dt className="text-slate-500">Kategori final</dt><dd>{a.final_category || "–"}</dd>
              <dt className="text-slate-500">Status task</dt><dd><StatusBadge v={a.task_status} /></dd>
              <dt className="text-slate-500">Status sharing</dt><dd>{a.sharing_status || "–"}</dd>
              <dt className="text-slate-500">Status terpicu</dt><dd><StatusBadge v={a.triggered_status} /></dd>
              <dt className="text-slate-500">Beban kerja (menit/bulan)</dt><dd>{a.workload === null ? "tidak diketahui" : fmt(a.workload)}</dd>
              <dt className="text-slate-500">Sumber</dt><dd>batch {data.source.batch_id}, baris {data.source.row_number}</dd>
            </dl>
          </Card>
          <Card title="Baseline assessment hasil impor (hanya baca)">
            <dl className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
              {Object.entries(data.baseline).filter(([k]) => k !== "extra").map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd>{v === null ? "–" : String(v)}</dd></div>
              ))}
            </dl>
          </Card>
          <Card title="Riwayat status">
            {data.history.length ? (
              <ul className="space-y-1">{data.history.map((h: any, i: number) => (
                <li key={i}>{dt(h.at)} · <b>{h.field}</b>: {h.old ?? "–"} → {h.new ?? "–"} <span className="text-slate-500">({h.actor})</span></li>
              ))}</ul>
            ) : <span className="text-slate-500">Belum ada perubahan sejak impor.</span>}
          </Card>
          <Card title="Isu">
            <ul className="mb-3 space-y-1">{data.issues.map((i: any) => (
              <li key={i.id}>#{i.id} {i.title} <StatusBadge v={i.status} /> <StatusBadge v={i.priority} /></li>
            ))}</ul>
            <ErrorBox msg={err} />
            <div className="flex gap-2">
              <input className={input} placeholder="Judul isu baru" value={title} onChange={(e) => setTitle(e.target.value)} />
              <button className={btn} disabled={!title.trim()} onClick={add}>Tambah</button>
            </div>
          </Card>
        </div>
      )}
    </Drawer>
  );
}

export default function Activities() {
  const [f, setF] = useState<Filters>({});
  const [q, setQ] = useState("");
  const [task, setTask] = useState("");
  const [trig, setTrig] = useState("");
  const [page, setPage] = useState(1);
  const [sort, toggle] = useSort("id");
  const [sel, setSel] = useState<number | null>(null);
  const params = { ...f, q, task_status: task, triggered_status: trig, sort: sort.key, order: sort.order };
  const { data, error } = useApi<any>(`/activities${qs({ ...params, page, page_size: 50 })}`);
  const reset = (fn: () => void) => { fn(); setPage(1); };
  return (
    <>
      <PageHeader title="Pelacak Aktivitas">
        <a className={btn2} href={`/api/v1/activities/export${qs({ ...f, q })}`}>Ekspor Excel</a>
      </PageHeader>
      <FilterBar value={f} onChange={(v) => reset(() => setF(v))}>
        <label className="text-xs text-slate-500">Cari
          <input className={input} value={q} placeholder="Aktivitas, aplikasi, SOP…" onChange={(e) => reset(() => setQ(e.target.value))} /></label>
        <label className="text-xs text-slate-500">Status task
          <select className={input} value={task} onChange={(e) => reset(() => setTask(e.target.value))}>
            <option value="">Semua</option><option>Done</option><option>Takeout</option><option>Confirmed Takeout by PIC</option><option>Decom - Still valid</option></select></label>
        <label className="text-xs text-slate-500">Terpicu
          <select className={input} value={trig} onChange={(e) => reset(() => setTrig(e.target.value))}>
            <option value="">Semua</option><option value="Fully Automated">Otomatis Penuh</option><option value="Partial Automated">Otomatis Sebagian</option><option value="Not Yet Triggered">Belum Terpicu</option></select></label>
      </FilterBar>
      <ErrorBox msg={error} />
      <Table rows={data?.items || []} sort={sort} onSort={toggle} onRow={(r) => setSel(r.id)} cols={[
        { key: "id", label: "ID", render: (r) => idLabel(r.id) },
        { key: "application", label: "Aplikasi" },
        { key: "activity_name", label: "Aktivitas", className: "max-w-xs truncate" },
        { key: "dept", label: "Dept" },
        { key: "team_qc", label: "Team QC" },
        { key: "final_category", label: "Kategori final" },
        { key: "task_status", label: "Task", render: (r) => <StatusBadge v={r.task_status} /> },
        { key: "sharing_status", label: "Sharing" },
        { key: "triggered_status", label: "Terpicu", render: (r) => <StatusBadge v={r.triggered_status} /> },
        { key: "last_updated", label: "Diperbarui", render: (r) => dt(r.last_updated) },
      ]} />
      <Pager page={page} size={50} total={data?.total || 0} onPage={setPage} />
      {sel && <ActivityDetail id={sel} onClose={() => setSel(null)} />}
    </>
  );
}
