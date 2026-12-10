"""Generates a small synthetic raw_eod-style workbook (demo/test data only, NOT the real source).

Usage: python -m tests.make_workbook sample_raw_eod.xlsx
"""
import io
import sys

from openpyxl import Workbook

HEADERS = ["DIV", "DEPT", "APPS", "APP PRIORITY", "CONCAT", "TYPE ACTIVITY", "ACTIVITY NAME", "SOP Name",
           "Team QC", "Durasi (Menit)", "Event Per Month", "Workload", "AO/Manual", "Flag", "Effort",
           "Category Action", "New Improvement Category Fixed", "Task Status", "Status Sharing",
           "Status Triggered", "Category Notes Status Triggered", "Tools Automation", "Job AO2", "New Target",
           "Dev", "Workload AO Tertrigger"]


def _row(n, app, cat, task=None, trig=None, dur=10, ev=10, tool=None, dept="PFIP", **kw):
    r = {"DIV": "IT CFB", "DEPT": dept, "APPS": app, "APP PRIORITY": "Mission Critical",
         "CONCAT": f"{app} - Activity {n}", "TYPE ACTIVITY": "Housekeeping", "ACTIVITY NAME": f"Activity {n}",
         "SOP Name": f"SOP {n}", "Team QC": "A/B - Dwi", "Durasi (Menit)": dur, "Event Per Month": ev,
         "Workload": None if dur is None or ev is None else dur * ev, "AO/Manual": "Manual",
         "New Improvement Category Fixed": cat, "Task Status": task,
         "Status Sharing": "Done" if task == "Done" else None, "Status Triggered": trig, "Tools Automation": tool}
    r.update(kw)
    return r


def sample_rows() -> list[dict]:
    rows = [
        _row(1, "AppA", "Automate", "Done", "Fully Automated", tool="Aion"),
        _row(2, "AppA", "Automate", "Done", "Fully Automated", tool="Shell script"),
        _row(3, "AppB", "Automate", "Done", "Fully Automated", tool="Grafana", dept="CSOM"),
        _row(4, "AppB", "Automate", "Done", "Partial Automated", tool="AION", dept="CSOM",
             **{"Workload AO Tertrigger": 7889400}),
        _row(5, "AppC", "Automate", "Done", "Not Yet Triggered", tool="AION",
             **{"Category Notes Status Triggered": "Tidak ada aktivitas ~3 bulan"}),
        _row(6, "AppC", "Automate", "Done", "Not Yet Triggered", dur=5, ev=4, tool="BMC"),
        _row(7, "AppC", "Automate", "Done", "Fully Automated", dur=None, ev=None, tool="AION"),
        _row(8, "AppD", "Automate", "Confirmed takeout by PIC"),
        _row(9, "AppD", "Automate", "Take Out"),
        _row(10, "AppD", "To Be Automated"),
        _row(11, "AppD", "To Be Automated", Flag=777, Effort=0, **{"Category Action": 0, "Tools Automation": 777}),
        _row(12, "AppE", "As Is"),
        _row(13, "AppE", "As Is", dur=None, ev=None),
        _row(14, "AppE", "As Is"),
        _row(15, "AppE", "No Action"),
        _row(16, "AppE", 0),
        _row(17, "AppF", "New Dismantled"),
    ]
    rows[16]["CONCAT"] = rows[15]["CONCAT"] = "AppE - Dup"  # duplicate CONCAT
    return rows


def build(rows: list[dict] | None = None, headers: list[str] | None = None) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Sheet1"
    hs = headers or HEADERS
    ws.append(hs)
    for r in rows if rows is not None else sample_rows():
        ws.append([r.get(h) for h in hs])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


if __name__ == "__main__":
    open(sys.argv[1] if len(sys.argv) > 1 else "sample_raw_eod.xlsx", "wb").write(build())
