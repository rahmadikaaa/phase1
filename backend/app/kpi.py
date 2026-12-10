"""KPI formulas. Pure functions over flat row dicts (see queries.COLS).

Definitions (SDD 5.x / business-rules):
- build_progress   = Done candidates / (Automate + To Be Automated)            [actual status]
- valid_progress   = Done candidates / candidates not Takeout/Confirmed Takeout/Decom  [PROVISIONAL:
                     exclusion rule unverified against source]
- adoption         = Fully Automated / Done, among Task Status = Done only
- workload         = durasi x event/month; unknown (None) is never treated as 0
- est. savings     = (workload - 10% workload) for Done rows with known workload  [ESTIMATE]
- actual triggered = only rows admin-validated; source 'Workload AO Tertrigger' is excluded
"""
from collections import Counter, defaultdict

CANDIDATE_CATEGORIES = {"Automate", "To Be Automated"}
EXCLUDED_STATUSES = {"Takeout", "Confirmed Takeout by PIC", "Decom - Still valid"}
REDUCTION = 0.10


def pct(n: float, d: float) -> float | None:
    return round(n / d * 100, 1) if d else None


def is_done(r) -> bool:
    return r["task_status"] == "Done"


def summarize(rows: list[dict]) -> dict:
    cand = [r for r in rows if r["final_category"] in CANDIDATE_CATEGORIES]
    done = [r for r in rows if is_done(r)]
    done_cand = [r for r in cand if is_done(r)]
    valid = [r for r in cand if r["task_status"] not in EXCLUDED_STATUSES]
    adopt = Counter(r["triggered_status"] for r in done)
    fully, partial, nyt = adopt["Fully Automated"], adopt["Partial Automated"], adopt["Not Yet Triggered"]
    sharing_done = sum(1 for r in done if r["sharing_status"] == "Done")
    return {
        "total_activities": len(rows),
        "applications": len({r["application"] for r in rows}),
        "unique_sops": len({r["sop_name"] for r in rows if r["sop_name"]}),
        "candidates": len(cand),
        "automation_done": len(done),
        "build_progress": pct(len(done_cand), len(cand)),
        "valid_candidates": len(valid),
        "valid_build_progress": pct(len(done_cand), len(valid)),
        "valid_build_progress_note": "Provisional: takeout/decom exclusion rule not yet verified against source.",
        "sharing_done": sharing_done,
        "adoption": {
            "fully_automated": fully,
            "partial_automated": partial,
            "not_yet_triggered": nyt,
            "done_unclassified": len(done) - fully - partial - nyt,
            "adoption_pct": pct(fully, len(done)),
        },
        "workload": workload_summary(rows),
    }


def workload_summary(rows: list[dict]) -> dict:
    known = [r for r in rows if r["workload"] is not None]
    done = [r for r in rows if is_done(r)]
    done_known = [r for r in done if r["workload"] is not None]
    baseline_done = sum(r["workload"] for r in done_known)
    after_done = baseline_done * REDUCTION
    validated = [r for r in rows if r["actual_validated"] and r["actual_triggered_workload"] is not None]
    unvalidated = [r for r in rows if r["workload_ao_triggered_source"] is not None and not r["actual_validated"]]
    by_cond = defaultdict(float)
    for r in known:
        by_cond[r["ao_manual_old"] or "Unknown"] += r["workload"]
    return {
        "baseline_total": sum(r["workload"] for r in known),
        "baseline_known_count": len(known),
        "unknown_workload_count": len(rows) - len(known),
        "baseline_done": baseline_done,
        "after_done": after_done,
        "estimated_savings": baseline_done - after_done,  # ESTIMATE, assumes flat 90% reduction
        "estimated_savings_hours": round((baseline_done - after_done) / 60, 1),
        "done_unknown_workload_count": len(done) - len(done_known),
        "baseline_by_ao_manual": dict(by_cond),
        "actual_triggered_validated": sum(r["actual_triggered_workload"] for r in validated),
        "actual_triggered_validated_count": len(validated),
        "triggered_unvalidated_excluded_count": len(unvalidated),
        "label": "estimated_savings is an estimate (flat 90% reduction), not validated actual savings.",
    }


def group_progress(rows: list[dict], key: str) -> list[dict]:
    groups: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        groups[r[key] or "(none)"].append(r)
    out = []
    for name, rs in sorted(groups.items()):
        cand = [r for r in rs if r["final_category"] in CANDIDATE_CATEGORIES]
        dc = [r for r in cand if is_done(r)]
        done = [r for r in rs if is_done(r)]
        fully = sum(1 for r in done if r["triggered_status"] == "Fully Automated")
        wl = workload_summary(rs)
        out.append({"name": name, "total": len(rs), "candidates": len(cand), "done": len(done),
                    "build_progress": pct(len(dc), len(cand)), "adoption_pct": pct(fully, len(done)),
                    "baseline_done": wl["baseline_done"], "estimated_savings": wl["estimated_savings"]})
    return out


# Not Yet Triggered reason buckets. Source: baseline 'Category Notes Status Triggered' (triggered_reason).
# Matching ignores case, whitespace and parentheses. Null, blank or unrecognised reasons fall into the last
# bucket so the buckets always sum to the Not Yet Triggered (Done) count.
NYT_REASONS = [
    ("no_activity_3m", "No activity for approximately 3 months", "tidak ada aktivitas ~3 bulan"),
    ("app_discontinued", "Application discontinued", "aplikasi telah dihentikan"),
    ("no_activity_handover", "No activity since handover", "tidak ada aktivitas sejak handover"),
    ("active_lt_1m", "Active for less than 1 month, pending validation", "aktif dalam < 1 bulan terakhir"),
]
NYT_OTHER = ("not_recorded", "Reason not recorded")


def _norm_reason(v) -> str:
    return " ".join(str(v or "").replace("(", " ").replace(")", " ").casefold().split())


def nyt_breakdown(rows: list[dict]) -> dict:
    """Reason breakdown of Not Yet Triggered among Done rows (same population as the adoption donut)."""
    nyt = [r for r in rows if is_done(r) and r["triggered_status"] == "Not Yet Triggered"]
    lookup = {_norm_reason(k): code for code, _, k in NYT_REASONS}
    counts: Counter = Counter()
    unmapped: Counter = Counter()
    for r in nyt:
        raw = (r.get("triggered_reason") or "").strip()
        code = lookup.get(_norm_reason(raw), NYT_OTHER[0])
        counts[code] += 1
        if code == NYT_OTHER[0] and raw:
            unmapped[raw] += 1
    items = [{"code": c, "label": l, "count": counts[c]} for c, l, _ in NYT_REASONS]
    items.append({"code": NYT_OTHER[0], "label": NYT_OTHER[1], "count": counts[NYT_OTHER[0]]})
    return {"total": len(nyt), "items": items, "other_recorded_reasons": dict(unmapped.most_common())}


# Presentation grouping of APP PRIORITY for the dashboard (source values are unchanged).
PRIORITY_GROUPS = [
    ("Mission Critical", "MC", {"Mission Critical"}),
    ("Business Critical", "BC", {"Business Critical"}),
    ("Business Important", "BI", {"Business Important"}),
    ("Business Support & No Priority", "BS", {"Business Support", "No Priority"}),
]
PRIORITY_UNKNOWN = ("Tidak diketahui", "?")


def _priority_row(name: str, code: str, rs: list[dict]) -> dict:
    done = [r for r in rs if is_done(r)]
    known = [r for r in done if r["workload"] is not None]
    basis = sum(r["workload"] for r in known)
    after = basis * REDUCTION
    return {
        "name": name, "code": code,
        "automated": len(done),
        "triggered": sum(1 for r in done if r["triggered_status"] in ("Fully Automated", "Partial Automated")),
        "not_triggered": sum(1 for r in done if r["triggered_status"] == "Not Yet Triggered"),
        "workload_basis": basis, "workload_after": after,  # ESTIMATE: flat 90% reduction, Done rows with known workload
        "reduction_pct": pct(basis - after, basis),
        "unknown_workload_count": len(done) - len(known),
    }


def priority_impact(rows: list[dict]) -> dict:
    """Done-only impact per APP PRIORITY. Workload after / reduction are ESTIMATES (see workload_summary)."""
    groups, seen = [], set()
    for name, code, members in PRIORITY_GROUPS:
        rs = [r for r in rows if r.get("app_priority") in members]
        seen.update(id(r) for r in rs)
        groups.append(_priority_row(name, code, rs))
    rest = [r for r in rows if id(r) not in seen]
    if any(is_done(r) for r in rest):
        groups.append(_priority_row(*PRIORITY_UNKNOWN[:1], PRIORITY_UNKNOWN[1], rest))
    total = _priority_row("Grand Total", "", rows)
    return {"items": groups, "total": total, "estimate": True}


def partial_summary(rows: list[dict]) -> dict:
    """Partial Automated (Done only) details. Uses existing source values and the existing 10% rule:
    remaining manual workload is an ESTIMATE (workload x 10%); missing values are unknown, never 0."""
    done = [r for r in rows if is_done(r)]
    part = [r for r in done if r["triggered_status"] == "Partial Automated"]

    def basis(rs: list[dict]) -> float:
        return sum(r["workload"] for r in rs if r["workload"] is not None)

    done_basis, part_basis = basis(done), basis(part)
    ev = [r["event_per_month"] for r in part if r["event_per_month"] is not None]
    by_priority = []
    for name, code, members in PRIORITY_GROUPS:
        rs = [r for r in part if r.get("app_priority") in members]
        by_priority.append({"name": name, "code": code, "count": len(rs), "workload_basis": basis(rs)})
    other = [r for r in part if not any(r.get("app_priority") in m for _, _, m in PRIORITY_GROUPS)]
    if other:
        by_priority.append({"name": PRIORITY_UNKNOWN[0], "code": PRIORITY_UNKNOWN[1], "count": len(other), "workload_basis": basis(other)})
    # Per-activity automation progress (automated process coverage / total process) is NOT in the imported data,
    # so it is reported as None (shown as N/A). Order: largest known manual workload first.
    top = sorted(part, key=lambda r: (r["workload"] is None, -(r["workload"] or 0), r["id"]))[:3]
    top_activities = [{"id": r["id"], "name": r["activity_name"], "application": r["application"],
                       "workload": r["workload"], "progress_pct": None} for r in top]
    return {
        "top_activities": top_activities,
        "count": len(part),
        "events_per_month": sum(ev), "events_unknown_count": len(part) - len(ev),
        "workload_basis": part_basis,
        "workload_remaining": part_basis * REDUCTION,  # ESTIMATE
        "workload_share_pct": pct(part_basis, done_basis),  # Partial basis workload / Done basis workload
        "unknown_workload_count": sum(1 for r in part if r["workload"] is None),
        "by_priority": by_priority,
    }


def count_by(rows: list[dict], key: str, only_done: bool = False) -> dict[str, int]:
    c = Counter((r[key] or "(none)") for r in rows if not only_done or is_done(r))
    return dict(c.most_common())
