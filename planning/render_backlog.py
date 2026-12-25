#!/usr/bin/env python3
"""Render planning/backlog.json into planning/BACKLOG.md.

Usage: python3 planning/render_backlog.py
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
data = json.loads((HERE / "backlog.json").read_text())
tasks = data["tasks"]
total = sum(t["points"] for t in tasks)

out = [
    "# Backlog",
    "",
    "Generated from `planning/backlog.json` by `planning/render_backlog.py`. **Edit the JSON, then re-run the script.**",
    "",
    f"Unit: **{data['unit']}**. {len(tasks)} tasks, **{total} points** in total.",
    "",
    "Every milestone is a **deliverable a real user can use**, deployed on staging (production for M6).",
    "",
    "| Milestone | Deliverable | Tasks | Points |",
    "|---|---|---|---|",
]
for m in data["milestones"]:
    n = sum(1 for t in tasks if t["milestone"] == m["id"])
    out.append(f"| **{m['title']}** | {m['deliverable']} | {n} | {m['points']} |")
out += ["", "Labels: `type:*` (feature, infra, ops, test, design, docs, bug), `area:*` (which part of the app) and `security`.", ""]

for m in data["milestones"]:
    out += [f"## {m['title']} — {m['points']} pts", "", f"**Deliverable:** {m['deliverable']}", "", f"**Done when:** {m['done']}", "",
            "| ID | Task | Pts | Depends on | Spec |", "|---|---|---|---|---|"]
    for t in (t for t in tasks if t["milestone"] == m["id"]):
        deps = ", ".join(t["depends_on"]) or "—"
        out.append(f"| {t['id']} | {t['title']} | {t['points']} | {deps} | {t['spec']} |")
    out.append("")
    for t in (t for t in tasks if t["milestone"] == m["id"]):
        out.append(f"<details><summary><b>{t['id']}</b> · {t['title']} ({t['points']} pts)</summary>\n")
        out += [f"- [ ] {c}" for c in t["acceptance"]]
        out.append(f"\nLabels: {', '.join('`'+l+'`' for l in t['labels'])}\n</details>\n")

(HERE / "BACKLOG.md").write_text("\n".join(out) + "\n")
print(f"Wrote BACKLOG.md: {len(tasks)} tasks, {total} pts")
