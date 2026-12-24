#!/bin/sh
# SPDX-License-Identifier: Unlicense
# Builds dist/belay-lab-ui-<VERSION>.zip, the files an application copies, plus SHA256SUMS.
# The zip holds one belay-ui/ folder so that it unpacks next to other vendored code.
set -eu
cd "$(dirname "$0")/.."
version=$(cat VERSION)
name="belay-lab-ui-$version"
rm -rf dist && mkdir -p dist/stage/belay-ui
cp -R css fonts icons js panels templates llms.txt GUIDE.md VERSION LICENSE NOTICE.md README.md CHANGELOG.md dist/stage/belay-ui/
# A fixed timestamp keeps the zip, and so its checksum, the same on each build.
find dist/stage -exec touch -t 202601010000 {} +
(cd dist/stage && find belay-ui -type f | LC_ALL=C sort | zip -q -X -D "../$name.zip" -@)
(cd dist && if command -v sha256sum >/dev/null; then sha256sum "$name.zip"; else shasum -a 256 "$name.zip"; fi > SHA256SUMS)
# Release notes: the CHANGELOG section for this version.
awk -v v="## $version" '$0==v{f=1;next} /^## /{f=0} f' CHANGELOG.md > dist/NOTES.md
rm -rf dist/stage
cat dist/SHA256SUMS
