import { useState } from "react";
import { qs, useApi } from "../api";
import { ErrorBox, PageHeader, Pager, Table, dt, input } from "../ui";

export default function Audit() {
  const [entity, setEntity] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useApi<any>(`/audit-logs${qs({ entity, page })}`);
  return (
    <>
      <PageHeader title="Audit Trail - 
       Semua terekam takpernah mati" />
      <label className="mb-4 block max-w-xs text-xs text-slate-500">Entitas
        <select className={input} value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
          <option value="">Semua</option>{["automation", "adoption", "issue", "follow_up", "import_batch", "snapshot"].map((x) => <option key={x}>{x}</option>)}</select></label>
      <ErrorBox msg={error} />
      <Table rows={data?.items || []} cols={[
        { key: "at", label: "Waktu", render: (r) => dt(r.at) }, { key: "actor", label: "Pelaku" }, { key: "action", label: "Aksi" },
        { key: "entity", label: "Entitas" }, { key: "entity_id", label: "ID" },
        { key: "before", label: "Sebelum", render: (r) => <code className="text-xs">{r.before ? JSON.stringify(r.before) : "–"}</code> },
        { key: "after", label: "Sesudah", render: (r) => <code className="text-xs">{r.after ? JSON.stringify(r.after) : "–"}</code> },
      ]} />
      <Pager page={page} size={50} total={data?.total || 0} onPage={setPage} />
    </>
  );
}
