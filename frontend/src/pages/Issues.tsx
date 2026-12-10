import { useState } from "react";
import { api, qs, useApi } from "../api";
import { Badge, Drawer, ErrorBox, Field, PageHeader, Pager, StatusBadge, Table, btn, btn2, idLabel, input } from "../ui";

function IssueForm({ issue, onClose, onSaved }: { issue?: any; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState({
    activity_id: issue?.activity_id ?? "", title: issue?.title ?? "", description: issue?.description ?? "", priority: issue?.priority ?? "Medium",
    followup_action: issue?.followup_action ?? "", assigned_pic: issue?.assigned_pic ?? "", target_date: issue?.target_date ?? "",
    status: issue?.status ?? "Open", resolution_notes: issue?.resolution_notes ?? "",
  });
  const [fu, setFu] = useState("");
  const [cur, setCur] = useState<any>(issue);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string, x: any) => setV({ ...v, [k]: x });
  const nul = (x: any) => (x === "" ? null : x);
  const save = async () => {
    try {
      if (issue) {
        const { activity_id, ...rest } = v;
        await api(`/issues/${issue.id}`, { method: "PATCH", body: Object.fromEntries(Object.entries(rest).map(([k, x]) => [k, nul(x)])) });
      } else {
        await api("/issues", { method: "POST", body: { ...Object.fromEntries(Object.entries(v).filter(([k]) => !["status", "resolution_notes"].includes(k)).map(([k, x]) => [k, nul(x)])), activity_id: Number(v.activity_id) } });
      }
      onSaved(); onClose();
    } catch (e: any) { setErr(e.message); }
  };
  const addFu = async () => {
    try { setCur(await api(`/issues/${issue.id}/follow-ups`, { method: "POST", body: { action: fu } })); setFu(""); setErr(null); onSaved(); }
    catch (e: any) { setErr(e.message); }
  };
  const toggleFu = async (f: any) => {
    try { setCur(await api(`/issues/${issue.id}/follow-ups/${f.id}`, { method: "PATCH", body: { done: !f.done } })); onSaved(); }
    catch (e: any) { setErr(e.message); }
  };
  return (
    <Drawer title={issue ? `Isu #${issue.id}` : "Isu baru"} onClose={onClose}>
      <ErrorBox msg={err} />
      <div className="grid gap-3">
        {!issue && <Field label="ID Aktivitas (angka)"><input type="number" min={1} className={input} value={v.activity_id} onChange={(e) => set("activity_id", e.target.value)} /></Field>}
        <Field label="Judul"><input className={input} value={v.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Deskripsi"><textarea rows={3} className={input} value={v.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prioritas"><select className={input} value={v.priority} onChange={(e) => set("priority", e.target.value)}>{["High", "Medium", "Low"].map((p) => <option key={p}>{p}</option>)}</select></Field>
          {issue && <Field label="Status"><select className={input} value={v.status} onChange={(e) => set("status", e.target.value)}>{["Open", "In Progress", "Resolved"].map((p) => <option key={p}>{p}</option>)}</select></Field>}
          <Field label="PIC yang ditugaskan"><input className={input} value={v.assigned_pic} onChange={(e) => set("assigned_pic", e.target.value)} /></Field>
          <Field label="Tanggal target"><input type="date" className={input} value={v.target_date} onChange={(e) => set("target_date", e.target.value)} /></Field>
        </div>
        <Field label="Aksi tindak lanjut"><textarea rows={2} className={input} value={v.followup_action} onChange={(e) => set("followup_action", e.target.value)} /></Field>
        {issue && <Field label="Catatan penyelesaian (wajib untuk menyelesaikan)"><textarea rows={2} className={input} value={v.resolution_notes} onChange={(e) => set("resolution_notes", e.target.value)} /></Field>}
        <div className="flex gap-2"><button className={btn} onClick={save} disabled={!v.title.trim()}>Simpan</button><button className={btn2} onClick={onClose}>Batal</button></div>
        {issue && (
          <div className="border-t pt-3">
            <h3 className="mb-2 text-sm font-semibold">Aksi tindak lanjut</h3>
            <ul className="mb-2 space-y-1 text-sm">{(cur?.follow_ups || []).map((f: any) => (
              <li key={f.id}><label className="flex gap-2"><input type="checkbox" checked={f.done} onChange={() => toggleFu(f)} /><span className={f.done ? "line-through text-slate-400" : ""}>{f.action}</span></label></li>
            ))}</ul>
            <div className="flex gap-2"><input className={input} placeholder="Aksi tindak lanjut baru" value={fu} onChange={(e) => setFu(e.target.value)} /><button className={btn} disabled={!fu.trim()} onClick={addFu}>Tambah</button></div>
          </div>
        )}
      </div>
    </Drawer>
  );
}

export default function Issues() {
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<any>(null);
  const { data, error, reload } = useApi<any>(`/issues${qs({ status, priority, overdue: overdue || undefined, page })}`);
  const reset = (fn: () => void) => { fn(); setPage(1); };
  return (
    <>
      <PageHeader title="Isu & Tindak Lanjut"><button className={btn} onClick={() => setEdit({})}>Isu baru</button></PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <label className="text-xs text-slate-500">Status<select className={input} value={status} onChange={(e) => reset(() => setStatus(e.target.value))}><option value="">Semua</option><option>Open</option><option>In Progress</option><option>Resolved</option></select></label>
        <label className="text-xs text-slate-500">Prioritas<select className={input} value={priority} onChange={(e) => reset(() => setPriority(e.target.value))}><option value="">Semua</option><option>High</option><option>Medium</option><option>Low</option></select></label>
        <label className="flex gap-2 pb-1 text-sm"><input type="checkbox" checked={overdue} onChange={(e) => reset(() => setOverdue(e.target.checked))} />Hanya yang terlambat</label>
      </div>
      <ErrorBox msg={error} />
      <Table rows={data?.items || []} onRow={setEdit} cols={[
        { key: "id", label: "Isu", render: (r) => `#${r.id}` },
        { key: "activity_id", label: "Aktivitas", render: (r) => idLabel(r.activity_id) },
        { key: "title", label: "Judul" },
        { key: "priority", label: "Prioritas", render: (r) => <StatusBadge v={r.priority} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge v={r.status} /> },
        { key: "assigned_pic", label: "PIC" },
        { key: "target_date", label: "Target", render: (r) => <>{r.target_date ?? "–"} {r.overdue && <Badge tone="red">terlambat</Badge>}</> },
        { key: "follow_ups", label: "Tindak lanjut", render: (r) => `${r.follow_ups.filter((f: any) => f.done).length}/${r.follow_ups.length}` },
      ]} />
      <Pager page={page} size={50} total={data?.total || 0} onPage={setPage} />
      {edit && <IssueForm issue={edit.id ? edit : undefined} onClose={() => setEdit(null)} onSaved={reload} />}
    </>
  );
}
