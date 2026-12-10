import { ReactNode, useState } from "react";
import { FILTER_KEYS, Filters, useApi } from "./api";

export const fmt = (n: number | null | undefined, digits = 0) =>
  n === null || n === undefined ? "–" : n.toLocaleString("id-ID", { maximumFractionDigits: digits });
export const pctf = (n: number | null | undefined) => (n === null || n === undefined ? "–" : `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`);
export const dt = (s?: string | null) => (s ? new Date(s).toLocaleString("id-ID") : "–");
export const idLabel = (id: number) => `ACT-${String(id).padStart(5, "0")}`;

export const btn = "rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50";
export const btn2 = "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50";
export const input = "w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none";

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm ${className}`}>
      {title && <h2 className="mb-2.5 text-sm font-semibold text-blue-900">{title}</h2>}
      {children}
    </section>
  );
}

// Hero KPI: same data as Kpi, presented as a large gradient block (optional progress ring for percentages).
export function KpiHero({ label, value, sub, tone = "blue", ring }: { label: string; value: ReactNode; sub?: string; tone?: "blue" | "green"; ring?: number | null }) {
  const bg = tone === "green" ? "from-green-800 to-green-600" : "from-blue-900 to-blue-600";
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl bg-gradient-to-br ${bg} px-5 py-4 text-white shadow-sm`}>
      <div className="min-w-0">
        <div className="text-sm opacity-90">{label}</div>
        <div className="text-4xl font-bold leading-tight">{value}</div>
        {sub && <div className="text-xs opacity-90">{sub}</div>}
      </div>
      {ring !== undefined && ring !== null && (
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(#4ade80 ${Math.min(100, ring)}%, rgba(255,255,255,.25) 0)` }} aria-hidden>
          <div className="h-11 w-11 rounded-full bg-blue-900" />
        </div>
      )}
    </div>
  );
}

export function Kpi({ label, value, sub, tone = "slate" }: { label: string; value: ReactNode; sub?: string; tone?: string }) {
  const color: Record<string, string> = { slate: "text-slate-900", green: "text-emerald-600", amber: "text-amber-600", red: "text-rose-600", indigo: "text-blue-700" };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className={`mt-0.5 text-2xl font-bold leading-tight ${tone === "slate" ? "text-blue-900" : color[tone]}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: string }) {
  const c: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700", green: "bg-emerald-100 text-emerald-700", amber: "bg-amber-100 text-amber-800",
    red: "bg-rose-100 text-rose-700", blue: "bg-sky-100 text-sky-700",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${c[tone]}`}>{children}</span>;
}

const TONES: Record<string, string> = {
  Done: "green", "Fully Automated": "green", Resolved: "green", "Partial Automated": "amber", "In Progress": "amber", Medium: "amber",
  "Not Yet Triggered": "red", Open: "red", High: "red", Takeout: "slate", "Confirmed Takeout by PIC": "slate",
};
// Display-only labels for adoption statuses; stored/API values are unchanged.
const ADOPTION_LABEL: Record<string, string> = { "Fully Automated": "Otomatis Penuh", "Partial Automated": "Otomatis Sebagian", "Not Yet Triggered": "Belum Terpicu" };
export const adoptLabel = (v: string) => ADOPTION_LABEL[v] ?? v;
export const StatusBadge = ({ v }: { v?: string | null }) => (v ? <Badge tone={TONES[v] || "blue"}>{adoptLabel(v)}</Badge> : <span className="text-slate-400">–</span>);

export function ErrorBox({ msg }: { msg: string | null }) {
  return msg ? <div role="alert" className="mb-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{msg}</div> : null;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold text-blue-900">{title}</h1>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

export type Col<T> = { key: string; label: string; render?: (r: T) => ReactNode; className?: string };
export function Table<T extends Record<string, any>>({ cols, rows, onRow, sort, onSort }: {
  cols: Col<T>[]; rows: T[]; onRow?: (r: T) => void;
  sort?: { key: string; order: string }; onSort?: (key: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            {cols.map((c) => (
              <th key={c.key} className={`px-3 py-2 font-medium ${onSort ? "cursor-pointer select-none" : ""}`} onClick={() => onSort?.(c.key)}>
                {c.label}{sort?.key === c.key ? (sort.order === "asc" ? " ▲" : " ▼") : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={r.id ?? i} className={onRow ? "cursor-pointer hover:bg-blue-50" : ""} onClick={() => onRow?.(r)}>
              {cols.map((c) => (
                <td key={c.key} className={`px-3 py-2 ${c.className || ""}`}>{c.render ? c.render(r) : (r[c.key] ?? "–")}</td>
              ))}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={cols.length} className="px-3 py-6 text-center text-slate-500">Tidak ada data</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
      <span>{fmt(total)} baris</span>
      <div className="flex items-center gap-2">
        <button className={btn2} disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        <span>Halaman {page} / {pages}</span>
        <button className={btn2} disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
  );
}

const FILTER_LABELS: Record<string, string> = {
  division: "Divisi", department: "Departemen", application: "Aplikasi", team_qc: "Team QC",
  activity_type: "Jenis aktivitas", tool: "Tools Automation", category: "Kategori improvement",
};
export function FilterBar({ value, onChange, children }: { value: Filters; onChange: (f: Filters) => void; children?: ReactNode }) {
  const { data } = useApi<Record<string, string[]>>("/filters/options");
  return (
    <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:grid-cols-4 xl:grid-cols-8">
      {FILTER_KEYS.map((k) => (
        <label key={k} className="text-xs text-slate-500">
          {FILTER_LABELS[k]}
          <select className={input} value={value[k] || ""} onChange={(e) => onChange({ ...value, [k]: e.target.value || undefined })}>
            <option value="">Semua</option>
            {(data?.[k] || []).map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      ))}
      {children}
    </div>
  );
}

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={onClose}>
      <aside className="h-full w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className={btn2} onClick={onClose}>Tutup</button>
        </div>
        {children}
      </aside>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs text-slate-600">{label}<div className="mt-0.5">{children}</div></label>;
}

export function useSort(initial = "id") {
  const [sort, setSort] = useState({ key: initial, order: "asc" });
  const toggle = (key: string) => setSort((s) => ({ key, order: s.key === key && s.order === "asc" ? "desc" : "asc" }));
  return [sort, toggle] as const;
}
