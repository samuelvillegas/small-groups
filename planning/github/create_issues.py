#!/usr/bin/env python3
"""Create labels, milestones and issues in GitHub from planning/backlog.json.

Uses the `gh` CLI (REST API). Safe to re-run: existing labels, milestones and
issues (matched by the "[M0-01]" title prefix) are reused, never duplicated.

Usage:
  python3 planning/github/create_issues.py [--repo samuelvillegas/small-groups] [--dry-run]
"""
import argparse, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LABEL_COLORS = {"type:": "1D76DB", "area:": "C5DEF5", "security": "B60205"}


def gh(*args, data=None):
    cmd = ["gh", "api", *args]
    res = subprocess.run(cmd, input=json.dumps(data) if data else None, capture_output=True, text=True)
    if res.returncode != 0:
        sys.exit(f"gh failed: {' '.join(cmd)}\n{res.stderr}")
    return json.loads(res.stdout) if res.stdout.strip() else None


def paged(path):
    items, page = [], 1
    while True:
        batch = gh(f"{path}{'&' if '?' in path else '?'}per_page=100&page={page}")
        items += batch
        if len(batch) < 100:
            return items
        page += 1


def body(t, spec_dir, numbers):
    deps = ", ".join(f"#{numbers[d]}" if d in numbers else d for d in t["depends_on"]) or "—"
    crit = "\n".join(f"- [ ] {c}" for c in t["acceptance"])
    return (f"{crit}\n\n**Spec:** `{spec_dir}` {t['spec']}\n**Depends on:** {deps}\n\n"
            f"**Story points:** {t['points']}\n\n<!-- backlog-id: {t['id']} -->")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default="samuelvillegas/small-groups")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    data = json.loads((ROOT / "backlog.json").read_text())
    repo = f"repos/{a.repo}"

    labels = sorted({l for t in data["tasks"] for l in t["labels"]})
    existing_labels = {l["name"] for l in paged(f"{repo}/labels")}
    for name in labels:
        if name not in existing_labels:
            color = next((c for p, c in LABEL_COLORS.items() if name.startswith(p)), "EDEDED")
            print("label   +", name)
            if not a.dry_run:
                gh("-X", "POST", f"{repo}/labels", "--input", "-", data={"name": name, "color": color})

    ms = {m["title"]: m["number"] for m in paged(f"{repo}/milestones?state=all")}
    ms_num = {}
    for m in data["milestones"]:
        if m["title"] not in ms:
            print("mile    +", m["title"])
            if not a.dry_run:
                desc = f"Deliverable: {m['deliverable']}\n\nDone when: {m['done']}\n\n{m['points']} story points."
                ms[m["title"]] = gh("-X", "POST", f"{repo}/milestones", "--input", "-",
                                    data={"title": m["title"], "description": desc})["number"]
        ms_num[m["id"]] = ms.get(m["title"])

    issues = paged(f"{repo}/issues?state=all")
    numbers = {}
    for i in issues:
        if i["title"].startswith("[M") and "]" in i["title"]:
            numbers[i["title"][1:i["title"].index("]")]] = i["number"]

    # pass 1: create missing issues
    for t in data["tasks"]:
        if t["id"] in numbers:
            continue
        print("issue   +", t["id"], t["title"], f"({t['points']} pts)")
        if not a.dry_run:
            r = gh("-X", "POST", f"{repo}/issues", "--input", "-", data={
                "title": f"[{t['id']}] {t['title']}", "body": body(t, data["spec_dir"], numbers),
                "labels": t["labels"], "milestone": ms_num[t["milestone"]]})
            numbers[t["id"]] = r["number"]

    # pass 2: rewrite bodies so "Depends on" links to issue numbers
    if not a.dry_run:
        for t in data["tasks"]:
            if t["depends_on"]:
                gh("-X", "PATCH", f"{repo}/issues/{numbers[t['id']]}", "--input", "-",
                   data={"body": body(t, data["spec_dir"], numbers)})
    print(f"done: {len(data['tasks'])} tasks, {sum(t['points'] for t in data['tasks'])} pts")


if __name__ == "__main__":
    main()
