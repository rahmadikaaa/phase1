import { useState } from "react";
import { Filters, qs, useApi } from "../api";
import { BarChart } from "../charts";
import { Card, ErrorBox, FilterBar, Kpi, PageHeader, Table, fmt, input, pctf } from "../ui";

export default function Workload() {
  const [f, setF] = useState<Filters>({});
  const [groupBy, setGroupBy] = useState("dept");
  const { data, error } = useApi<any>(`/workload/summary${qs({ ...f, group_by: groupBy })}`);
  const s = data?.summary;
  return (
    <>
      <PageHeader title="Analitik Beban Kerja" />
      <FilterBar value={f} onChange={setF}>
        <label className="text-xs text-slate-500">Kelompokkan berdasarkan
          <select className={input} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            <option value="dept">Departemen</option><option value="application">Aplikasi</option><option value="team_qc">Team QC</option><option value="division">Divisi</option></select></label>
      </FilterBar>
      <ErrorBox msg={error} />
      {s && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Beban kerja baseline (diketahui)" value={`${fmt(s.baseline_total)} menit/bulan`} sub={`${fmt(s.unknown_workload_count)} aktivitas dengan beban kerja tidak diketahui (tidak dihitung sebagai 0)`} />
            <Kpi label="Done: baseline" value={`${fmt(s.baseline_done)} menit/bulan`} sub={s.done_unknown_workload_count ? `${s.done_unknown_workload_count} baris Done tanpa beban kerja` : undefined} />
            <Kpi label="Done: beban kerja sesudah (10%)" value={`${fmt(s.after_done)} menit/bulan`} sub="ESTIMASI" tone="amber" />
            <Kpi label="Estimasi Penghematan" value={`${fmt(s.estimated_savings)} menit/bulan`} sub={`≈ ${fmt(s.estimated_savings_hours, 1)} jam/bulan · ESTIMASI, bukan aktual tervalidasi`} tone="indigo" />
          </div>
          <Card title="Beban kerja triggered aktual (hanya yang tervalidasi)">
            <div className="text-2xl font-semibold">{fmt(s.actual_triggered_validated)} menit/bulan <span className="text-sm font-normal text-slate-500">dari {s.actual_triggered_validated_count} aktivitas tervalidasi</span></div>
            <p className="mt-1 text-xs text-slate-500">{s.triggered_unvalidated_excluded_count} nilai sumber “Workload AO Tertrigger” dikecualikan dari total sampai divalidasi Admin (Pemantauan Adoption). Estimasi dan aktual tidak pernah digabungkan.</p>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Beban kerja baseline berdasarkan kondisi awal AO/Manual">
              <BarChart horizontal label="menit/bulan" labels={Object.keys(s.baseline_by_ao_manual)} data={Object.values(s.baseline_by_ao_manual) as number[]} />
            </Card>
            <Card title="Estimasi penghematan per kelompok">
              <BarChart horizontal label="menit/bulan" labels={data.groups.map((g: any) => g.name).slice(0, 15)} data={data.groups.map((g: any) => g.estimated_savings).slice(0, 15)} />
            </Card>
          </div>
          <Table rows={data.groups.map((g: any) => ({ ...g, id: g.name }))} cols={[
            { key: "name", label: "Kelompok" }, { key: "total", label: "Aktivitas" }, { key: "done", label: "Done" },
            { key: "baseline_done", label: "Baseline (Done)", render: (r) => fmt(r.baseline_done) },
            { key: "estimated_savings", label: "Estimasi penghematan", render: (r) => fmt(r.estimated_savings) },
            { key: "build_progress", label: "Build %", render: (r) => pctf(r.build_progress) },
          ]} />
        </div>
      )}
    </>
  );
}
