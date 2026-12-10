from app.normalize import parse_row

BASE = {"DIV": "D", "DEPT": "X", "APPS": "A", "ACTIVITY NAME": "n",
        "New Improvement Category Fixed": "Automate", "Task Status": "Done"}


def _triggered(value):
    parsed, _errors, counters = parse_row({**BASE, "Status Triggered": value})
    return parsed, counters


def test_not_yet_triggered_automated_maps_to_canonical():
    parsed, counters = _triggered("Not Yet Triggered Automated")
    assert parsed["triggered_status"] == "Not Yet Triggered"
    assert not any(k.startswith("unknown_value") for k in counters)


def test_unrelated_value_still_flagged_unknown():
    _, counters = _triggered("Something Else")
    assert counters.get("unknown_value:triggered_status")
