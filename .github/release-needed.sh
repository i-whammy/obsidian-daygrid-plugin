#!/usr/bin/env bash
# Says whether the release workflow has work to do for the version in manifest.json.
set -euo pipefail

version="$(jq -r .version manifest.json)"
releases="$(gh api --paginate "repos/$GITHUB_REPOSITORY/releases?per_page=100" | jq -s --arg version "$version" 'add | map(select(.tag_name == $version))')"

if jq -e 'any(.[]; .draft == false)' <<< "$releases" > /dev/null; then
	missing="$(jq -r 'map(select(.draft == false))[0].assets | ["main.js", "manifest.json", "styles.css"] - map(.name) | join(" ")' <<< "$releases")"
	if [ -n "$missing" ] && [ "$GITHUB_REF_TYPE" = tag -o "$GITHUB_EVENT_NAME" = workflow_dispatch ]; then
		needed=true reason="$version is published without $missing"
	else
		needed=false reason="$version is already published"
	fi
elif jq -e 'length > 0' <<< "$releases" > /dev/null; then
	needed=false reason="A draft of $version already exists. Publish or delete it by hand"
elif [ "$GITHUB_REF" != refs/heads/main ]; then
	needed=false reason="$version has no release yet, but new versions are published only from main"
else
	needed=true reason="$version has no release yet"
fi

echo "::notice::$reason"
echo "needed=$needed" >> "$GITHUB_OUTPUT"
