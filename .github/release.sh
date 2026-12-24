#!/bin/sh
# Publishes the plugins as the next release (v1, v2, …) if anything changed since
# the latest one. Bots read index.json of the latest release and download the
# files of the same tag. Usage: release.sh <plugincheck> <commit>
set -eu
repo=SnisLab/wavebutler-plugins
check=$1 commit=$2
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

code=$(curl -sSL -o "$tmp/old.json" -w '%{http_code}' "https://github.com/$repo/releases/latest/download/index.json")
case "$code" in
	200) "$check" index -previous "$tmp/old.json" plugins > "$tmp/index.json" ;;
	404) "$check" index plugins > "$tmp/index.json" ;; # no release yet
	*) echo "cannot read the published index: $code"; exit 1 ;;
esac
if [ "$code" = 200 ] && cmp -s "$tmp/old.json" "$tmp/index.json"; then
	echo "The plugins have not changed, no release needed."
	exit 0
fi

tags=$(gh api --paginate "repos/$repo/git/matching-refs/tags/v" --jq '.[].ref')
last=$(printf '%s\n' "$tags" | sed -n 's#^refs/tags/v\([0-9][0-9]*\)$#\1#p' | sort -n | tail -n 1)
next=v$((${last:-0} + 1))
gh release create "$next" "$tmp/index.json" --repo "$repo" --target "$commit" --latest --title "$next" --generate-notes
echo "Published $next."
