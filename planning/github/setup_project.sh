#!/usr/bin/env bash
# Create the GitHub Project (v2) for small-groups and load every backlog issue into it,
# with its story points in a "Points" number field.
#
# Requirements: gh CLI logged in, with the project scope:
#   gh auth refresh -s project
#
# Usage: planning/github/setup_project.sh [owner] [repo] ["Project title"]
# Safe to re-run: reuses the project and field by name; items already in the project are kept.
set -euo pipefail
OWNER="${1:-samuelvillegas}"
REPO="${2:-small-groups}"
TITLE="${3:-Small Groups}"

num=$(gh project list --owner "$OWNER" --format json --jq ".projects[] | select(.title==\"$TITLE\") | .number" | head -1)
if [ -z "$num" ]; then
  num=$(gh project create --owner "$OWNER" --title "$TITLE" --format json --jq .number)
  echo "Created project #$num"
fi
gh project link "$num" --owner "$OWNER" --repo "$OWNER/$REPO" >/dev/null 2>&1 || true
pid=$(gh project view "$num" --owner "$OWNER" --format json --jq .id)

fid=$(gh project field-list "$num" --owner "$OWNER" --format json --jq '.fields[] | select(.name=="Points") | .id')
if [ -z "$fid" ]; then
  fid=$(gh project field-create "$num" --owner "$OWNER" --name "Points" --data-type NUMBER --format json --jq .id)
  echo "Created field Points"
fi

# Every backlog issue ("[M0-01] …"), with its points read from the issue body.
gh issue list --repo "$OWNER/$REPO" --state all --limit 500 --json url,title,body \
  --jq '.[] | select(.title|test("^\\[M[0-9]-[0-9]+\\]")) | [.url, (.body|capture("\\*\\*Story points:\\*\\* (?<p>[0-9]+)").p)] | @tsv' |
while IFS=$'\t' read -r url pts; do
  item=$(gh project item-add "$num" --owner "$OWNER" --url "$url" --format json --jq .id)
  gh project item-edit --id "$item" --project-id "$pid" --field-id "$fid" --number "$pts" >/dev/null
  echo "added $url ($pts pts)"
done

echo "Done: https://github.com/users/$OWNER/projects/$num"
echo "Tip: in the project, group or slice by Milestone and show the Points sum."
