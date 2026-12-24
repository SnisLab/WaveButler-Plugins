#!/bin/sh
# Publishes the plugins as the next release if anything changed since
# the latest one. Bots read index.json of the latest release and download the
# files of the same tag. Usage: release.sh <plugincheck> <commit>
set -eu
repo=SnisLab/WaveButler-Plugins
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

# v1.0.0, v1.0.1, … v1.0.99, v1.1.0, … v1.99.99, v2.0.0
tags=$(gh api --paginate "repos/$repo/git/matching-refs/tags/v" --jq '.[].ref')
last=$(printf '%s\n' "$tags" | sed -n 's#^refs/tags/v\([0-9]*\.[0-9]*\.[0-9]*\)$#\1#p' | sort -V | tail -n 1)
next=$(echo "${last:-1.0.-1}" | awk -F. -v max=99 '{
	if (++$3 > max) { $3 = 0; $2++ }
	if ($2 > max) { $2 = 0; $1++ }
	printf "v%d.%d.%d", $1, $2, $3
}')
gh release create "$next" "$tmp/index.json" --repo "$repo" --target "$commit" --latest --title "$next" --generate-notes
echo "Published $next."
