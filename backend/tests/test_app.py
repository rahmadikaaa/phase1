from sqlalchemy import select

from app.db import SessionLocal
from app.models import AssessmentBaseline, SourceRow
from tests.conftest import API, upload
from tests.make_workbook import HEADERS, build, sample_rows


# ---------- import & validation ----------
def test_stage_reports_anomalies_without_creating_activities(client):
    b = upload(client, build()).json()
    assert b["status"] == "staged" and b["total_rows"] == 17 and b["valid_rows"] == 17
    a = b["report"]["anomalies"]
    assert a["placeholder_null:flag"] == 1 and a["placeholder_null:effort"] == 1
    assert a["placeholder_null:tools_automation"] == 1 and a["placeholder_null:category_action"] == 1
    assert a["missing_final_category"] == 1
    assert a["duplicate_concat_rows"] == 2
    assert a["triggered_workload_outlier"] == 1
    assert client.get(f"{API}/activities").json()["total"] == 0


def test_missing_required_header_blocks_confirm(client):
    b = upload(client, build(headers=[h for h in HEADERS if h != "Task Status"])).json()
    assert b["report"]["blocking_errors"]
    assert client.post(f"{API}/imports/{b['id']}/confirm").status_code == 422


def test_invalid_rows_skipped_and_reconciled(client):
    rows = sample_rows()
    rows[0]["APPS"] = None
    b = upload(client, build(rows)).json()
    assert b["valid_rows"] == 16 and b["report"]["row_error_count"] == 1
    done = client.post(f"{API}/imports/{b['id']}/confirm").json()
    assert done["report"]["reconciliation"] == {"total_rows": 17, "imported": 16, "skipped_invalid": 1}


def test_rejects_non_xlsx(client):
    assert upload(client, b"x", "a.csv").status_code == 400
    assert upload(client, b"not excel", "a.xlsx").status_code == 400


def test_second_confirm_blocked_and_rollback(client):
    b1 = upload(client, build()).json()
    client.post(f"{API}/imports/{b1['id']}/confirm")
    b2 = upload(client, build()).json()
    assert client.post(f"{API}/imports/{b2['id']}/confirm").status_code == 409
    assert client.post(f"{API}/imports/{b1['id']}/rollback").json()["status"] == "rolled_back"
    assert client.get(f"{API}/activities").json()["total"] == 0
    with SessionLocal() as db:  # lineage kept
        assert db.scalar(select(SourceRow).where(SourceRow.batch_id == b1["id"]).limit(1)) is not None


def test_rollback_blocked_after_tracking_changes(loaded):
    loaded.patch(f"{API}/adoption/5", json={"triggered_status": "Partial Automated"})
    b = loaded.get(f"{API}/imports").json()[0]
    assert loaded.post(f"{API}/imports/{b['id']}/rollback").status_code == 409


# ---------- KPIs ----------
def test_dashboard_kpis(loaded):
    s = loaded.get(f"{API}/dashboard/summary").json()
    assert s["total_activities"] == 17
    assert s["candidates"] == 11 and s["automation_done"] == 7
    assert s["build_progress"] == 63.6  # 7/11
    assert s["valid_candidates"] == 9 and s["valid_build_progress"] == 77.8  # 7/9, takeouts excluded
    ad = s["adoption"]
    assert (ad["fully_automated"], ad["partial_automated"], ad["not_yet_triggered"]) == (4, 1, 2)
    assert ad["adoption_pct"] == 57.1  # 4/7 of Done
    assert s["by_category"]["Automate"] == 9
    assert s["by_tool_done"]["AION"] == 4  # 'Aion' normalized; Shell script -> Shell Script
    assert s["by_tool_done"]["Shell Script"] == 1


def test_not_yet_triggered_breakdown_from_dataset(loaded):
    s = loaded.get(f"{API}/dashboard/summary").json()
    b = s["not_yet_triggered_breakdown"]
    counts = {i["code"]: i["count"] for i in b["items"]}
    assert b["total"] == s["adoption"]["not_yet_triggered"] == 2
    assert counts["no_activity_3m"] == 1 and counts["not_recorded"] == 1
    assert sum(counts.values()) == b["total"]


def test_nyt_breakdown_buckets_sum_and_unmapped_reasons():
    from app.kpi import nyt_breakdown
    mk = lambda reason, task="Done", trig="Not Yet Triggered": {"task_status": task, "triggered_status": trig, "triggered_reason": reason}
    rows = [mk("Tidak ada aktivitas (~3 bulan)"), mk(" aplikasi  telah dihentikan "), mk("Tidak ada aktivitas sejak handover"),
            mk("Aktif dalam < 1 bulan terakhir"), mk(None), mk("  "), mk("Under Review"),
            mk("Aplikasi telah dihentikan", task=None), mk("x", trig="Fully Automated")]
    b = nyt_breakdown(rows)
    counts = {i["code"]: i["count"] for i in b["items"]}
    assert b["total"] == 7 and sum(counts.values()) == 7 and len(b["items"]) == 5
    assert counts == {"no_activity_3m": 1, "app_discontinued": 1, "no_activity_handover": 1, "active_lt_1m": 1, "not_recorded": 3}
    assert b["other_recorded_reasons"] == {"Under Review": 1}


def test_build_progress_by_team_qc(loaded):
    s = loaded.get(f"{API}/dashboard/summary").json()
    t = {g["name"]: g for g in s["by_team_qc"]}
    assert sum(g["done"] for g in t.values()) == s["automation_done"] == 7
    assert sum(g["candidates"] for g in t.values()) == s["candidates"] == 11
    assert all(g["build_progress"] is None or g["name"] for g in t.values())
    assert "(none)" not in t
    f = loaded.get(f"{API}/dashboard/summary?department=CSOM").json()
    assert sum(g["done"] for g in f["by_team_qc"]) == 2  # filters respected
    assert s["build_progress"] == 63.6  # existing KPI unchanged


def test_team_qc_missing_grouped_as_tidak_diketahui():
    from app.kpi import group_progress
    rows = [{"team_qc": "Tidak diketahui", "final_category": "Automate", "task_status": "Done", "triggered_status": None,
             "workload": None, "ao_manual_old": None, "actual_validated": False, "actual_triggered_workload": None,
             "workload_ao_triggered_source": None},
            {"team_qc": "Tidak diketahui", "final_category": "Takeout", "task_status": None, "triggered_status": None,
             "workload": None, "ao_manual_old": None, "actual_validated": False, "actual_triggered_workload": None,
             "workload_ao_triggered_source": None}]
    g = group_progress(rows, "team_qc")[0]
    assert (g["name"], g["done"], g["candidates"], g["build_progress"]) == ("Tidak diketahui", 1, 1, 100.0)


def test_priority_impact_matches_done_totals(loaded):
    s = loaded.get(f"{API}/dashboard/summary").json()
    p = s["priority_impact"]
    t = p["total"]
    assert t["automated"] == s["automation_done"] == 7
    assert t["triggered"] + t["not_triggered"] == t["automated"]
    assert sum(g["automated"] for g in p["items"]) == t["automated"]  # no Done row lost
    assert t["workload_basis"] == 520 and t["workload_after"] == 52 and p["estimate"] is True


def test_partial_automated_detail(loaded):
    s = loaded.get(f"{API}/dashboard/summary").json()
    p = s["partial_automated_detail"]
    assert p["count"] == s["adoption"]["partial_automated"] == 1
    assert sum(g["count"] for g in p["by_priority"]) == p["count"]
    assert len(p["top_activities"]) == min(3, p["count"])
    assert all(t["progress_pct"] is None for t in p["top_activities"])  # no source for coverage -> N/A
    assert p["workload_remaining"] == p["workload_basis"] * 0.1
    assert p["workload_share_pct"] == round(p["workload_basis"] / s["workload"]["baseline_done"] * 100, 1)


def test_workload_unknown_is_not_zero_and_estimate_labelled(loaded):
    w = loaded.get(f"{API}/workload/summary").json()["summary"]
    assert w["baseline_done"] == 520 and w["after_done"] == 52 and w["estimated_savings"] == 468
    assert w["done_unknown_workload_count"] == 1
    assert w["unknown_workload_count"] == 2  # Done row 7 and As Is row 13
    assert "estimate" in w["label"]


def test_untrusted_triggered_workload_excluded_until_validated(loaded):
    w = loaded.get(f"{API}/workload/summary").json()["summary"]
    assert w["actual_triggered_validated"] == 0 and w["triggered_unvalidated_excluded_count"] == 1
    # validation requires an admin-entered actual
    assert loaded.patch(f"{API}/adoption/4", json={"actual_validated": True}).status_code == 422
    r = loaded.patch(f"{API}/adoption/4", json={"actual_triggered_workload": 80, "actual_validated": True})
    assert r.status_code == 200
    w = loaded.get(f"{API}/workload/summary").json()["summary"]
    assert w["actual_triggered_validated"] == 80 and w["triggered_unvalidated_excluded_count"] == 0


def test_filters(loaded):
    s = loaded.get(f"{API}/dashboard/summary", params={"department": "CSOM"}).json()
    assert s["total_activities"] == 2 and s["automation_done"] == 2


# ---------- baseline integrity & tracking ----------
def test_tracking_patch_keeps_baseline_and_writes_history_and_audit(loaded):
    before = loaded.get(f"{API}/activities/5").json()["baseline"]
    r = loaded.patch(f"{API}/adoption/5", json={"triggered_status": "Fully Automated", "owner": "Budi"},
                     headers={"X-Actor": "rina"})
    assert r.status_code == 200
    d = loaded.get(f"{API}/activities/5").json()
    assert d["baseline"] == before and d["baseline"]["triggered_status"] == "Not Yet Triggered"
    assert d["activity"]["triggered_status"] == "Fully Automated"
    assert d["history"][0]["old"] == "Not Yet Triggered" and d["history"][0]["actor"] == "rina"
    logs = loaded.get(f"{API}/audit-logs", params={"entity": "adoption"}).json()["items"]
    assert logs[0]["actor"] == "rina" and logs[0]["before"]["triggered_status"] == "Not Yet Triggered"
    s = loaded.get(f"{API}/dashboard/summary").json()
    assert s["adoption"]["fully_automated"] == 5


def test_build_sharing_adoption_independent(loaded):
    loaded.patch(f"{API}/automations/10", json={"task_status": "Done"})
    d = loaded.get(f"{API}/activities/10").json()["activity"]
    assert d["task_status"] == "Done" and d["sharing_status"] is None and d["triggered_status"] is None


def test_patch_validation(loaded):
    assert loaded.patch(f"{API}/automations/1", json={"task_status": "Bogus"}).status_code == 422
    assert loaded.patch(f"{API}/automations/1", json={"final_category": "As Is"}).status_code == 422
    assert loaded.patch(f"{API}/automations/9999", json={"repo": "Y"}).status_code == 404


def test_baseline_has_no_write_path_and_raw_preserved(loaded):
    with SessionLocal() as db:
        b = db.get(AssessmentBaseline, 11)
        assert b.extra.get("flag") is None  # 777 -> null in baseline
        raw = db.scalars(select(SourceRow).where(SourceRow.row_number == 12)).one().raw
        assert raw["Flag"] == 777 and raw["Tools Automation"] == 777  # raw value preserved


# ---------- lists, issues, reports ----------
def test_activity_list_search_sort_paginate_export(loaded):
    r = loaded.get(f"{API}/activities", params={"q": "appc", "page_size": 2, "sort": "id", "order": "desc"}).json()
    assert r["total"] == 3 and len(r["items"]) == 2 and r["items"][0]["id"] == 7
    assert loaded.get(f"{API}/activities", params={"page_size": 500}).status_code == 422
    x = loaded.get(f"{API}/activities/export")
    assert x.status_code == 200 and x.content[:2] == b"PK"


def test_automations_pipeline(loaded):
    r = loaded.get(f"{API}/automations", params={"pipeline_only": True}).json()
    assert {i["id"] for i in r["items"]} == {8, 9, 10, 11}


def test_issue_lifecycle(loaded):
    assert loaded.post(f"{API}/issues", json={"activity_id": 999, "title": "x"}).status_code == 422
    i = loaded.post(f"{API}/issues", json={"activity_id": 5, "title": "No trigger", "priority": "High",
                                           "target_date": "2020-01-01"}).json()
    assert i["status"] == "Open" and i["overdue"] is True
    assert loaded.patch(f"{API}/issues/{i['id']}", json={"status": "Resolved"}).status_code == 422
    loaded.post(f"{API}/issues/{i['id']}/follow-ups", json={"action": "Ping PIC"})
    r = loaded.patch(f"{API}/issues/{i['id']}", json={"status": "Resolved", "resolution_notes": "ok"}).json()
    assert r["status"] == "Resolved" and r["overdue"] is False and len(r["follow_ups"]) == 1
    assert loaded.get(f"{API}/issues", params={"status": "Open"}).json()["total"] == 0
    assert loaded.get(f"{API}/audit-logs", params={"entity": "issue"}).json()["total"] >= 2


def test_snapshots_are_immutable_history_for_monthly(loaded):
    assert loaded.get(f"{API}/reports/monthly").json()["snapshot"] is None
    s1 = loaded.post(f"{API}/reports/snapshots", json={"kind": "monthly", "label": "M1"}).json()
    loaded.patch(f"{API}/adoption/5", json={"triggered_status": "Fully Automated"})
    s2 = loaded.post(f"{API}/reports/snapshots", json={"kind": "monthly", "label": "M2"}).json()
    rep = loaded.get(f"{API}/reports/monthly").json()
    assert rep["snapshot"]["id"] == s2["id"] and rep["previous"]["id"] == s1["id"]
    assert rep["comparison"]["fully_automated"] == 1
    old = loaded.get(f"{API}/reports/monthly", params={"snapshot_id": s1["id"]}).json()
    assert old["snapshot"]["data"]["summary"]["adoption"]["fully_automated"] == 4  # unchanged by later edits
    assert loaded.patch(f"{API}/reports/snapshots/{s1['id']}", json={}).status_code in (404, 405)


def test_weekly_report(loaded):
    loaded.patch(f"{API}/automations/10", json={"task_status": "Done"})
    w = loaded.get(f"{API}/reports/weekly").json()
    assert len(w["newly_done"]) == 1 and w["not_yet_triggered_count"] == 2
