import { useCallback, useEffect, useState } from "react";
import { tr } from "./i18n";

const BASE = "/api/v1";
export const getActor = () => localStorage.getItem("actor") || "admin";
export const setActor = (a: string) => localStorage.setItem("actor", a.trim() || "admin");

export class ApiError extends Error {}

function errMsg(body: any, status: number): string {
  const d = body?.detail;
  if (typeof d === "string") return tr(d);
  if (Array.isArray(d)) return d.map((e) => `${(e.loc || []).slice(1).join(".")}: ${tr(e.msg)}`).join("; ");
  if (d?.message) return `${tr(d.message)}: ${(d.errors || []).map(tr).join("; ")}`;
  return tr(`Request failed (${status})`);
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = { "X-Actor": getActor() };
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(BASE + path, { method: opts.method || "GET", headers, body });
  if (!res.ok) throw new ApiError(errMsg(await res.json().catch(() => null), res.status));
  return res.json();
}

export function qs(params: Record<string, unknown>): string {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && p.set(k, String(v)));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function useApi<T = any>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(() => {
    setLoading(true);
    api<T>(path).then((d) => { setData(d); setError(null); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, error, loading, reload };
}

export const FILTER_KEYS = ["division", "department", "application", "team_qc", "activity_type", "tool", "category"] as const;
export type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;
