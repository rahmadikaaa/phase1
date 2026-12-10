"""Header mapping and value normalization for the raw_eod workbook."""
import math
import re
from datetime import date, datetime

# header (normalized) -> (field, kind)   kind: text | num | cat:<name>
def _h(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip().lower())


_COLUMNS = {
    "DIV": ("division", "text"),
    "DEPT": ("dept", "text"),
    "APPS": ("application", "text"),
    "APP PRIORITY": ("app_priority", "text"),
    "CONCAT": ("concat_key", "text"),
    "TYPE ACTIVITY": ("type_activity", "text"),
    "ACTIVITY NAME": ("activity_name", "text"),
    "SOP Name": ("sop_name", "text"),
    "Link Confluence": ("link_confluence", "text"),
    "Team QC": ("team_qc", "text"),
    "Durasi (Menit)": ("durasi", "num"),
    "Event Per Month": ("event_per_month", "num"),
    "Workload": ("workload_source", "num"),
    "AO/Manual": ("ao_manual_old", "text"),
    "AO/Manual (New)": ("ao_manual_new", "text"),
    "New Improvement Category Fixed": ("final_category", "cat:category"),
    "Task Status": ("task_status", "cat:task_status"),
    "Status Sharing": ("sharing_status", "text"),
    "Status Triggered": ("triggered_status", "cat:triggered"),
    "Category Notes Status Triggered": ("triggered_reason", "text"),
    "Tools Automation": ("tools_automation", "cat:tool"),
    "Category Action": ("category_action", "text"),
    "Job AO2": ("job_ao2", "text"),
    "New Target": ("new_target", "text"),
    "Dev": ("dev", "text"),
    "QC": ("qc", "text"),
    "Repo": ("repo", "text"),
    "Doc": ("doc", "text"),
    "Workload AO Tertrigger": ("workload_ao_triggered_source", "num"),
    # kept in baseline.extra
    "Flag": ("flag", "text"),
    "Effort": ("effort", "text"),
    "Priority": ("priority", "text"),
    "Technology": ("technology", "text"),
    "Tools": ("tools", "text"),
    "New Target Week": ("new_target_week", "text"),
    "Additional Notes": ("notes", "text"),
    "Reason": ("reason", "text"),
    "Adhoc/Regular": ("adhoc_regular", "text"),
    "Administrasi": ("administrasi", "text"),
    "Current Status": ("current_status", "text"),
    "FMC/Mobile": ("fmc_mobile", "text"),
    "PoV Operation": ("pov_operation", "text"),
}
COLUMNS = {_h(k): v for k, v in _COLUMNS.items()}
REQUIRED_HEADERS = ["DIV", "DEPT", "APPS", "ACTIVITY NAME", "New Improvement Category Fixed", "Task Status"]
EXTRA_FIELDS = {"flag", "effort", "priority", "technology", "tools", "new_target_week", "notes", "reason",
                "adhoc_regular", "administrasi", "current_status", "fmc_mobile", "pov_operation"}

# 777 / 0 mean "empty" only in these source-defined fields
PLACEHOLDER_NULL_FIELDS = {"flag", "effort", "tools", "technology", "tools_automation", "category_action",
                           "new_target", "new_target_week"}
PLACEHOLDERS = {"777", "0"}

CANON = {
    "category": ["As Is", "No Action", "Automate", "To Be Automated", "New Dismantled", "Old Dismantled"],
    "task_status": ["Done", "Confirmed Takeout by PIC", "Takeout", "Decom - Still valid"],
    "triggered": ["Fully Automated", "Partial Automated", "Not Yet Triggered"],
    "tool": ["AION", "Shell Script", "Grafana", "BMC", "DSC", "CICD", "AO", "Not Automate"],
}


def _key(s: str) -> str:
    return re.sub(r"[\s\-_]+", "", s.lower())


_CANON_LOOKUP = {name: {_key(v): v for v in vals} for name, vals in CANON.items()}
_CANON_LOOKUP["task_status"][_key("take out")] = "Takeout"
_CANON_LOOKUP["task_status"][_key("Decom - Still valid")] = "Decom - Still valid"
# ADR-002: source label for Not Yet Triggered (Admin-confirmed same meaning)
_CANON_LOOKUP["triggered"][_key("Not Yet Triggered Automated")] = "Not Yet Triggered"


def blank(v) -> bool:
    return v is None or (isinstance(v, float) and math.isnan(v)) or (isinstance(v, str) and not v.strip())


def jsonable(v):
    if isinstance(v, (datetime, date)):
        return v.isoformat()
    if isinstance(v, float) and math.isnan(v):
        return None
    return v


def to_num(v):
    if blank(v):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).strip().replace(",", ""))
    except ValueError:
        raise ValueError(f"not a number: {v!r}")


def to_text(v) -> str | None:
    if blank(v):
        return None
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    if isinstance(v, (datetime, date)):
        return v.isoformat()
    return str(v).strip()


def parse_row(raw_by_header: dict) -> tuple[dict, list[str], dict]:
    """Return (parsed_fields, errors, counters). Raw values are kept elsewhere untouched."""
    parsed: dict = {}
    errors: list[str] = []
    counters: dict[str, int] = {}

    def bump(k):
        counters[k] = counters.get(k, 0) + 1

    for header, value in raw_by_header.items():
        spec = COLUMNS.get(_h(header))
        if not spec:
            continue
        field, kind = spec
        try:
            if kind == "num":
                val = to_num(value)
            else:
                val = to_text(value)
        except ValueError as e:
            errors.append(f"{header}: {e}")
            continue
        if val is not None and field in PLACEHOLDER_NULL_FIELDS and str(val) in PLACEHOLDERS:
            val = None
            bump(f"placeholder_null:{field}")
        if val is not None and kind.startswith("cat:"):
            canon = _CANON_LOOKUP[kind[4:]].get(_key(val))
            if canon is None:
                if field == "final_category" and val in PLACEHOLDERS:
                    val = None
                    bump("missing_final_category")
                else:
                    bump(f"unknown_value:{field}")
            else:
                if canon != val:
                    bump("spelling_normalized")
                val = canon
        elif val is None and field == "final_category":
            bump("missing_final_category")
        parsed[field] = val

    if not parsed.get("application"):
        errors.append("APPS is empty")
    if not parsed.get("activity_name"):
        errors.append("ACTIVITY NAME is empty")

    d, e, src = parsed.get("durasi"), parsed.get("event_per_month"), parsed.get("workload_source")
    if d is not None and e is not None:
        parsed["workload"] = d * e
        if src is not None and abs(src - d * e) > 0.01:
            bump("workload_mismatch")
    else:
        parsed["workload"] = src  # may be None => unknown, never 0
        if src is None:
            bump("workload_unknown")
    return parsed, errors, counters
