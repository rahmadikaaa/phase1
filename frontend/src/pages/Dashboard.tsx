import { useState } from "react";
import { Link } from "react-router-dom";
import { Filters, qs, useApi } from "../api";
import { BarChart } from "../charts";
import { NYT_REASON_LABEL } from "../i18n";
import { Card, Empty, ErrorBox, FilterBar, Kpi, KpiHero, PageHeader, fmt, pctf } from "../ui";

type NytItem = { code: string; label: string; count: number };
function NytBreakdown({ b }: { b?: { total: number; items: NytItem[]; other_recorded_reasons: Record<string, number> } }) {
  if (!b) return null;
  const max = Math.max(1, ...b.items.map((i) => i.count));
  const other = Object.entries(b.other_recorded_reasons);
  const label = (i: NytItem) => NYT_REASON_LABEL[i.code] ?? i.label;
  return (
    <Card title="Rincian Aktivitas Belum Terpicu">
      <ul className="space-y-3">
        {b.items.map((i) => (
          <li key={i.code}>
            <div className="flex justify-between gap-2 text-xs text-slate-600">
              <span>{label(i)}</span><b className="text-slate-800">{fmt(i.count)}</b>
            </div>
            <div className="mt-1 h-2 rounded bg-slate-100" role="progressbar" aria-label={label(i)} aria-valuemin={0} aria-valuemax={b.total} aria-valuenow={i.count}>
              <div className="h-2 rounded bg-red-500" style={{ width: `${(i.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-between border-t pt-2 text-sm font-semibold text-slate-700">
        <span>Total</span><span>{fmt(b.total)} aktivitas</span>
      </div>
      {other.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          "Alasan tidak tercatat" juga mencakup alasan lain yang tercatat di sumber: {other.map(([k, v]) => `${k} (${v})`).join(", ")}.
        </p>
      )}
    </Card>
  );
}
// Small donut: segment lengths are the raw counts' exact proportions; total in the centre, simple legend below.
function CompactDonut({ labels, data, colors, caption }: { labels: string[]; data: number[]; colors: string[]; caption: string }) {
  const total = data.reduce((a, b) => a + b, 0);
  const R = 40, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative aspect-square w-40 max-w-full">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`${fmt(total)} ${caption}`}>
          <circle cx="50" cy="50" r={R} fill="none" stroke="#e2e8f0" strokeWidth="14" />
          {total > 0 && data.map((v, i) => {
            const len = (v / total) * C;
            const el = <circle key={labels[i]} cx="50" cy="50" r={R} fill="none" stroke={colors[i]} strokeWidth="14"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} />;
            offset += len;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <div className="text-4xl font-bold leading-none text-blue-900">{fmt(total)}</div>
          <div className="mt-1 text-xs text-slate-500">{caption}</div>
        </div>
      </div>
      <ul className="w-full space-y-1 text-xs">
        {labels.map((l, i) => (
          <li key={l} className="flex items-center gap-1.5">
            <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[i] }} />
            <span className="min-w-0 flex-1 truncate text-slate-600">{l}</span>
            <b className="text-slate-800">{fmt(data[i])}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TopAct = { id: number; name: string; application: string; workload: number | null; progress_pct: number | null };
type PartialDetail = {
  top_activities: TopAct[];
  count: number; events_per_month: number; events_unknown_count: number; workload_basis: number; workload_remaining: number;
  workload_share_pct: number | null; unknown_workload_count: number; by_priority: { name: string; code: string; count: number; workload_basis: number }[];
};
function PartialPanel({ d }: { d?: PartialDetail }) {
  if (!d) return null;
  const max = Math.max(1, ...d.by_priority.map((p) => p.count));
  const stat = (label: string, value: string, note?: string) => (
    <div className="flex items-baseline justify-between gap-2 border-t border-slate-100 py-1 text-xs">
      <span className="text-slate-600">{label}{note && <span className="block text-[10px] text-slate-400">{note}</span>}</span>
      <b className="shrink-0 text-sm text-slate-800">{value}</b>
    </div>
  );
  return (
    <Card title="Otomatis Sebagian" className="min-w-0">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="text-4xl font-bold leading-none text-amber-600">{fmt(d.count)}</span>
        <span className="text-xs text-slate-500">aktivitas Otomatis Sebagian (selesai)</span>
      </div>
      {stat("Jumlah event", `${fmt(d.events_per_month)} /bulan`, d.events_unknown_count ? `${d.events_unknown_count} aktivitas tanpa data event (bukan 0)` : "Total Event Per Month")}
      {stat("Beban kerja manual (basis)", `${fmt(d.workload_basis)} menit/bulan`, d.unknown_workload_count ? `${d.unknown_workload_count} aktivitas tanpa beban kerja (bukan 0)` : undefined)}
      {stat("Beban kerja manual tersisa (estimasi)", `${fmt(d.workload_remaining, 1)} menit/bulan`, "ESTIMASI: 10% × basis")}
      {stat("Beban kerja yang masih perlu diotomasi", pctf(d.workload_share_pct), "Basis Otomatis Sebagian / basis seluruh aktivitas selesai")}
      <div className="mt-1 border-t border-slate-100 pt-1.5">
        <div className="mb-1 text-[11px] font-semibold text-slate-500">3 Aktivitas Teratas</div>
        <ul className="space-y-1.5">
          {d.top_activities.map((a) => (
            <li key={a.id} className="text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 flex-1 truncate" title={`${a.name} · ${a.application}`}>{a.name}</span>
                <b className="shrink-0 text-slate-700">{a.progress_pct === null ? "N/A" : pctf(a.progress_pct)}</b>
              </div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-blue-100" role="progressbar" aria-label={`Progres otomasi ${a.name}`}
                aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.progress_pct ?? undefined}>
                <div className="h-full bg-blue-600" style={{ width: `${a.progress_pct ?? 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
        {d.top_activities.some((a) => a.progress_pct === null) && (
          <p className="mt-1 text-[10px] text-slate-400">N/A: cakupan proses otomatis per aktivitas belum tersedia di data impor. Urutan: workload terbesar.</p>
        )}
        <Link to="/adoption?triggered_status=Partial%20Automated" className="mt-1 inline-block text-[11px] font-medium text-blue-600 hover:underline">
          Lihat semua {fmt(d.count)} aktivitas →
        </Link>
      </div>
      <div className="mt-1.5 border-t border-slate-100 pt-1.5">
        <div className="mb-1 text-[11px] font-semibold text-slate-500">Distribusi per prioritas</div>
        <ul className="space-y-1">
          {d.by_priority.map((p) => (
            <li key={p.code} className="flex items-center gap-2 text-[11px]">
              <span className="w-6 shrink-0 font-bold text-blue-900">{p.code}</span>
              <i className="block h-2 flex-1 overflow-hidden rounded bg-blue-100"><s className="block h-full bg-amber-500" style={{ width: `${(p.count / max) * 100}%` }} /></i>
              <b className="w-6 shrink-0 text-right">{fmt(p.count)}</b>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

type PRow = { name: string; code: string; automated: number; triggered: number; not_triggered: number; workload_basis: number; workload_after: number; reduction_pct: number | null; unknown_workload_count: number };
type PImpact = { items: PRow[]; total: PRow };
const TAG: Record<string, string> = { MC: "bg-red-100 text-red-800", BC: "bg-amber-100 text-amber-800", BI: "bg-blue-100 text-blue-800", BS: "bg-violet-100 text-violet-800" };

function ImpactByPriority({ p }: { p?: PImpact }) {
  if (!p) return null;
  const th = "px-2 py-1 text-right font-semibold text-slate-500";
  return (
    <Card title="Dampak Otomasi per Prioritas (hanya aktivitas selesai · beban kerja sesudah = ESTIMASI)">
      <div className="overflow-x-auto">
        <table className="w-full text-[12px] leading-tight">
          <thead><tr>
            <th className={`${th} !text-left`}>Prioritas</th><th className={th}>Aktivitas Selesai Otomasi</th><th className={th}>Terpicu</th>
            <th className={`${th} bg-amber-50`}>Belum Terpicu</th><th className={th}>Basis beban kerja (menit)</th>
            <th className={th}>Beban kerja sesudah (est., menit)</th><th className={th}>Reduksi (est.)</th>
          </tr></thead>
          <tbody>
            {p.items.map((r) => (
              <tr key={r.name} className="border-t border-slate-100">
                <td className="whitespace-nowrap px-2 py-1">{r.name} <span className={`ml-1 rounded-full px-1.5 py-px text-[10px] font-bold ${TAG[r.code] || "bg-slate-100 text-slate-600"}`}>{r.code}</span></td>
                <td className="px-2 py-1 text-right">{fmt(r.automated)}</td><td className="px-2 py-1 text-right">{fmt(r.triggered)}</td>
                <td className="bg-amber-50 px-2 py-1 text-right">{fmt(r.not_triggered)}</td>
                <td className="px-2 py-1 text-right">{fmt(r.workload_basis)}</td><td className="px-2 py-1 text-right">{fmt(r.workload_after, 1)}</td>
                <td className="px-2 py-1"><div className="flex items-center justify-end gap-1.5"><b>{pctf(r.reduction_pct)}</b>
                  <i className="block h-1.5 w-14 overflow-hidden rounded bg-blue-100"><s className="block h-full bg-blue-600" style={{ width: `${r.reduction_pct ?? 0}%` }} /></i></div></td>
              </tr>
            ))}
            <tr className="bg-blue-50 font-bold text-blue-900">
              <td className="px-2 py-1">{p.total.name}</td><td className="px-2 py-1 text-right">{fmt(p.total.automated)}</td><td className="px-2 py-1 text-right">{fmt(p.total.triggered)}</td>
              <td className="px-2 py-1 text-right">{fmt(p.total.not_triggered)}</td><td className="px-2 py-1 text-right">{fmt(p.total.workload_basis)}</td>
              <td className="px-2 py-1 text-right">{fmt(p.total.workload_after, 1)}</td><td className="px-2 py-1 text-right">{pctf(p.total.reduction_pct)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {p.total.unknown_workload_count > 0 && <p className="mt-1.5 text-[11px] text-slate-500">{fmt(p.total.unknown_workload_count)} aktivitas selesai tanpa beban kerja tidak dihitung (bukan 0).</p>}
    </Card>
  );
}

function WorkloadByPriority({ p }: { p?: PImpact }) {
  if (!p) return null;
  const max = Math.max(1, ...p.items.map((r) => r.workload_basis));
  return (
    <Card title="Beban Kerja Sebelum vs Sesudah Otomasi per Prioritas (menit/bulan · sesudah = ESTIMASI)">
      <div className="mb-1 flex gap-4 text-[11px] text-slate-500">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-blue-400" />Basis beban kerja (sebelum)</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-blue-900" />Beban kerja sesudah (estimasi)</span>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${p.items.length}, minmax(0, 1fr))` }}>
        {p.items.map((r) => (
          <div key={r.name} className="min-w-0 text-center">
            <div className="relative flex h-28 items-end justify-center gap-1 border-b border-slate-200 pt-5">
              <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap rounded border border-green-300 bg-green-100 px-1.5 text-[10px] font-bold leading-4 text-green-700">↓ {pctf(r.reduction_pct)}</span>
              {[["bg-blue-400", r.workload_basis, 0], ["bg-blue-900", r.workload_after, 1]].map(([c, v, d]) => (
                <div key={String(c)} className="flex h-full w-1/3 max-w-[56px] flex-col items-center justify-end">
                  <span className="text-[10px] font-semibold">{fmt(v as number, d as number)}</span>
                  <div className={`w-full ${c}`} style={{ height: `${Math.max(((v as number) / max) * 100, 1)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-0.5 text-[11px] font-semibold leading-tight">{r.name}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function FocusNextAction({ s }: { s: any }) {
  const done = s.automation_done, a = s.adoption;
  const items: React.ReactNode[] = [];
  if (a.not_yet_triggered > 0)
    items.push(<>Prioritaskan tindak lanjut terhadap <b>{fmt(a.not_yet_triggered)}</b> aktivitas yang belum terpicu ({pctf(done ? (a.not_yet_triggered / done) * 100 : null)} dari aktivitas selesai).</>);
  if (a.partial_automated > 0)
    items.push(<>Analisis <b>{fmt(a.partial_automated)}</b> aktivitas Otomatis Sebagian untuk mengidentifikasi hambatan dan peluang otomasi.</>);
  const qc = (s.by_team_qc || []).filter((t: any) => t.candidates > 0 && t.build_progress !== null && t.name !== "Tidak diketahui")
    .sort((x: any, y: any) => x.build_progress - y.build_progress)[0];
  if (qc)
    items.push(<>Percepat build pada <b>{qc.name}</b>, progres terendah: {pctf(qc.build_progress)} ({fmt(qc.done)}/{fmt(qc.candidates)} kandidat).</>);
  if ((s.by_team_qc || []).some((t: any) => t.name === "Tidak diketahui"))
    items.push(<>Lengkapi informasi Team QC pada aktivitas yang belum teridentifikasi.</>);
  if (!items.length) return null;
  return (
    <Card title="Fokus & Tindak Lanjut">
      <ol className="grid gap-1">
        {items.map((t, i) => (
          <li key={i} className="flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1 text-[12.5px] leading-snug">
            <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-blue-600 text-[11px] font-bold text-white">{i + 1}</span><div>{t}</div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default function Dashboard() {
  const [f, setF] = useState<Filters>({});
  const { data: s, error, loading } = useApi<any>(`/dashboard/summary${qs(f)}`);
  const noData = s && !s.has_data;
  return (
    <>
      <PageHeader title="Dashboard Monitoring ITSMOps" />
      <FilterBar value={f} onChange={setF} />
      <ErrorBox msg={error} />
      {loading && !s && <div className="text-slate-500">Memuat…</div>}
      {noData && <Empty>Belum ada data. <Link className="text-blue-600 underline" to="/import">Impor workbook assessment</Link> untuk memulai.</Empty>}
      {s && !noData && (
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <KpiHero label="Progres Build Automation" value={pctf(s.build_progress)} sub="Persentase penyelesaian dihitung dari aktivitas Done dibandingkan total kandidat otomasi." ring={s.build_progress} />
            <KpiHero tone="green" label="Estimasi Penghematan Beban Kerja" value={`${fmt(s.workload.estimated_savings)} menit/bulan`} sub={`≈ ${fmt(s.workload.estimated_savings_hours, 1)} jam · ESTIMASI (pengurangan 90%)`} />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Total aktivitas" value={fmt(s.total_activities)} sub={`${s.applications} aplikasi · ${fmt(s.unique_sops)} SOP`} />
            <Kpi label="Aktivitas Selesai Otomasi" value={fmt(s.automation_done)} sub={`dari ${fmt(s.candidates)} kandidat`} tone="indigo" />
            <Kpi label="Tingkat Adopsi" value={pctf(s.adoption.adoption_pct)} sub={`${fmt(s.adoption.fully_automated)} dari ${fmt(s.automation_done)} aktivitas selesai`} tone="green" />
            <Kpi label="Otomatis Penuh" value={fmt(s.adoption.fully_automated)} tone="green" />
            <Kpi label="Otomatis Sebagian" value={fmt(s.adoption.partial_automated)} tone="amber" />
            <Kpi label="Belum Terpicu" value={fmt(s.adoption.not_yet_triggered)} tone="red" />
          </div>
          <div className="grid gap-3 text-xs text-slate-500 md:grid-cols-2">
            <div>Progres kandidat valid: <b>{pctf(s.valid_build_progress)}</b> dari {fmt(s.valid_candidates)} kandidat. Angka ini masih bersifat sementara karena aturan pengecualian Takeout dan Dismantled belum diverifikasi.</div>
            <div>Sharing/Deployment Selesai: <b>{fmt(s.sharing_done)}</b> (independen dari adopsi) · Isu Terbuka: <b>{s.open_issues}</b></div>
          </div>
          <ImpactByPriority p={s.priority_impact} />
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            <Card title="Distribusi Adopsi (Aktivitas Selesai)">
              <CompactDonut labels={["Otomatis Penuh", "Otomatis Sebagian", "Belum Terpicu"]}
                data={[s.adoption.fully_automated, s.adoption.partial_automated, s.adoption.not_yet_triggered]}
                colors={["#10b981", "#f59e0b", "#ef4444"]} caption="Selesai" />
            </Card>
            <NytBreakdown b={s.not_yet_triggered_breakdown} />
            <PartialPanel d={s.partial_automated_detail} />
            <Card title="Progres Build per Team QC (%)" className="min-w-0">
              <BarChart horizontal showValues label="Build %" labels={(s.by_team_qc || []).map((d: any) => `${d.name} (${fmt(d.done)}/${fmt(d.candidates)})`)}
                data={(s.by_team_qc || []).map((d: any) => d.build_progress)} max={100} />
              <p className="mt-2 text-xs text-slate-500">Label: selesai/kandidat. Progres = Done ÷ kandidat otomasi.</p>
            </Card>
            <Card title="Distribusi Kategori Final">
              <BarChart horizontal label="Aktivitas" labels={Object.keys(s.by_category)} data={Object.values(s.by_category) as number[]} />
            </Card>
            <Card title="Distribusi Tools Otomasi (Selesai)">
              <BarChart horizontal label="Selesai" labels={Object.keys(s.by_tool_done)} data={Object.values(s.by_tool_done) as number[]} />
            </Card>
          </div>
          <WorkloadByPriority p={s.priority_impact} />
          <FocusNextAction s={s} />
        </div>
      )}
    </>
  );
}
