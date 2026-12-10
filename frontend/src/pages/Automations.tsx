import { useState } from "react";
import { Filters, api, qs, useApi } from "../api";
import { Drawer, ErrorBox, Field, FilterBar, PageHeader, Pager, StatusBadge, Table, btn, btn2, idLabel, input, useSort } from "../ui";

const TASK = ["", "Done", "Confirmed Takeout by PIC", "Takeout", "Decom - Still valid"];
const TEXT_FIELDS: [string, string][] = [
  ["job_name", "Automation / Job AO2"], ["tools_automation", "Tools Automation"], ["category_action", "Category Action"],
  ["dev_pic", "PIC Development"], ["target", "Target penyelesaian"], ["sharing_status", "Status sharing / deployment"],
  ["repo", "Repo (Y/kosong)"], ["doc", "Dokumen (Y/kosong)"],
];

function EditAutomation({ row, onClose, onSaved }: { row: any; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState<Record<string, string>>({ task_status: row.task_status || "", ...Object.fromEntries(TEXT_FIELDS.map(([k]) => [k, row[k] || ""])) });
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    try {
      const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === "" ? null : x]));
      await api(`/automations/${row.id}`, { method: "PATCH", body });
      onSaved(); onClose();
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <Drawer title={`${idLabel(row.id)} · ${row.activity_name}`} onClose={onClose}>
      <p className="mb-3 text-xs text-slate-500">Status build, sharing/deployment, dan adopsi bersifat independen. Nilai baseline hasil impor tidak pernah ditimpa.</p>
      <ErrorBox msg={err} />
      <div className="grid gap-3">
        <Field label="Status task (build)"><select className={input} value={v.task_status} onChange={(e) => setV({ ...v, task_status: e.target.value })}>
          {TASK.map((t) => <option key={t} value={t}>{t || "(kosong)"}</option>)}</select></Field>
        {TEXT_FIELDS.map(([k, l]) => (
          <Field key={k} label={l}><input className={input} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>
        ))}
        <div className="flex gap-2"><button className={btn} onClick={save}>Simpan</button><button className={btn2} onClick={onClose}>Batal</button></div>
      </div>
    </Drawer>
  );
}

export default function Automations() {
  const [f, setF] = useState<Filters>({});
  const [q, setQ] = useState("");
  const [task, setTask] = useState("");
  const [pipeline, setPipeline] = useState(false);
  const [page, setPage] = useState(1);
  const [sort, toggle] = useSort("id");
  const [sel, setSel] = useState<any>(null);
  const { data, error, reload } = useApi<any>(`/automations${qs({ ...f, q, task_status: task, pipeline_only: pipeline || undefined, sort: sort.key, order: sort.order, page })}`);
  const reset = (fn: () => void) => { fn(); setPage(1); };
  return (
    <>
      <PageHeader title="Pelacak Otomasi" />
      <FilterBar value={f} onChange={(x) => reset(() => setF(x))}>
        <label className="text-xs text-slate-500">Cari<input className={input} value={q} onChange={(e) => reset(() => setQ(e.target.value))} /></label>
        <label className="text-xs text-slate-500">Status task
          <select className={input} value={task} onChange={(e) => reset(() => setTask(e.target.value))}>{TASK.map((t) => <option key={t} value={t}>{t || "Semua"}</option>)}</select></label>
        <label className="flex items-end gap-2 pb-1 text-xs text-slate-600"><input type="checkbox" checked={pipeline} onChange={(e) => reset(() => setPipeline(e.target.checked))} />Hanya pipeline (belum Done)</label>
      </FilterBar>
      <ErrorBox msg={error} />
      <Table rows={data?.items || []} sort={sort} onSort={toggle} onRow={setSel} cols={[
        { key: "id", label: "Aktivitas", render: (r) => idLabel(r.id) },
        { key: "job_name", label: "Automation / Job" },
        { key: "activity_name", label: "Nama aktivitas", className: "max-w-xs truncate" },
        { key: "tools_automation", label: "Tools" },
        { key: "category_action", label: "Category Action" },
        { key: "dev_pic", label: "PIC Dev" },
        { key: "target", label: "Target" },
        { key: "task_status", label: "Status task", render: (r) => <StatusBadge v={r.task_status} /> },
        { key: "repo", label: "Repo" }, { key: "doc", label: "Dok" },
        { key: "sharing_status", label: "Sharing" },
      ]} />
      <Pager page={page} size={50} total={data?.total || 0} onPage={setPage} />
      {sel && <EditAutomation row={sel} onClose={() => setSel(null)} onSaved={reload} />}
    </>
  );
}
