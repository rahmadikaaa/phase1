import { ReactNode, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { getActor, setActor } from "./api";
import Activities from "./pages/Activities";
import Adoption from "./pages/Adoption";
import Audit from "./pages/Audit";
import Automations from "./pages/Automations";
import Dashboard from "./pages/Dashboard";
import ImportPage from "./pages/Import";
import Issues from "./pages/Issues";
import Reports from "./pages/Reports";
import Workload from "./pages/Workload";

// Lucide icons (ISC licence), inlined from the official SVG sources so no new dependency is needed.
const ICONS: Record<string, ReactNode> = {
  "layout-dashboard": <><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></>,
  "clipboard-list": <><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></>,
  workflow: <><rect width="8" height="8" x="3" y="3" rx="2" /><path d="M7 11v4a2 2 0 0 0 2 2h4" /><rect width="8" height="8" x="13" y="13" rx="2" /></>,
  "chart-no-axes-combined": <><path d="M12 16v5" /><path d="M16 14.639V21" /><path d="M20 10.656V21" /><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" /><path d="M4 18.463V21" /><path d="M8 14.656V21" /></>,
  "clipboard-check": <><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></>,
  "chart-column": <><path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></>,
  "calendar-days": <><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M8 13h.01" /><path d="M12 13h.01" /><path d="M16 13h.01" /><path d="M8 17h.01" /><path d="M12 17h.01" /><path d="M16 17h.01" /></>,
  history: <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></>,
  database: <><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" /></>,
};
function Icon({ name }: { name: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">{ICONS[name]}</svg>
  );
}

const NAV = [
  ["/dashboard", "Dashboard", "layout-dashboard"], ["/activities", "Activity Tracker", "clipboard-list"], ["/automations", "Automation Tracker", "workflow"],
  ["/adoption", "Adoption Monitoring", "chart-no-axes-combined"], ["/issues", "Issue & Follow-up", "clipboard-check"], ["/workload", "Workload Analytics", "chart-column"],
  ["/reports", "Weekly & Monthly Reports", "calendar-days"], ["/audit", "Audit Trail", "history"], ["/import", "Settings & Data Import", "database"],
];

export default function App() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebarCollapsed") === "1");
  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem("sidebarCollapsed", c ? "0" : "1"); return !c; });
  const [actor, setA] = useState(getActor());
  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-800 md:flex" style={{ fontFamily: '"Segoe UI", system-ui, sans-serif' }}>
      <header className="flex items-center justify-between bg-blue-950 p-3 text-white md:hidden">
        <span className="font-semibold">Pancasila Tracker</span>
        <button aria-label="Toggle menu" className="rounded border border-slate-600 px-2 py-1" onClick={() => setOpen(!open)}>Menu</button>
      </header>
      <nav className={`${open ? "block" : "hidden"} w-full shrink-0 bg-blue-950 p-3 text-blue-100 transition-[width] md:block md:min-h-screen ${collapsed ? "md:w-16 md:px-2" : "md:w-56"}`}>
        <div className={`mb-4 hidden items-center md:flex ${collapsed ? "justify-center" : "justify-between px-2"}`}>
          {!collapsed && <span className="text-lg font-semibold text-white">Pancasila Tracker</span>}
          <button onClick={toggleCollapsed} aria-label={collapsed ? "Expand sidebar" : "Minimize sidebar"} title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            className="rounded border border-blue-800 px-2 py-0.5 text-sm text-blue-200 hover:bg-blue-900">{collapsed ? "»" : "«"}</button>
        </div>
        <ul className="space-y-1">
          {NAV.map(([to, label, icon]) => (
            <li key={to}>
              <NavLink to={to} onClick={() => setOpen(false)} aria-label={label}
                className={({ isActive }) => `group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm ${collapsed ? "md:h-10 md:justify-center md:px-0" : ""} ${isActive ? "bg-blue-600 font-medium text-white [&>svg]:text-white" : "hover:bg-blue-900 [&>svg]:text-white/60"}`}>
                <Icon name={icon} />
                <span className={collapsed ? "md:hidden" : ""}>{label}</span>
                {collapsed && (
                  <span role="tooltip" className="pointer-events-none absolute left-full z-50 ml-2 hidden whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-xs font-normal text-white shadow md:group-hover:block md:group-focus-visible:block">{label}</span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
        <label className={`mt-6 block px-2 text-xs text-blue-300 ${collapsed ? "md:hidden" : ""}`}>
          Acting as (audit)
          <input className="mt-1 w-full rounded border border-blue-800 bg-blue-900 px-2 py-1 text-sm text-white" value={actor}
            onChange={(e) => { setA(e.target.value); setActor(e.target.value); }} />
        </label>
      </nav>
      <main className="min-w-0 flex-1 p-3 md:p-5">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/automations" element={<Automations />} />
          <Route path="/adoption" element={<Adoption />} />
          <Route path="/issues" element={<Issues />} />
          <Route path="/workload" element={<Workload />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/audit" element={<Audit />} />
          <Route path="/import" element={<ImportPage />} />
        </Routes>
      </main>
    </div>
  );
}
