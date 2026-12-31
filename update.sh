#!/bin/bash
# Copies a new build of the game into public/, pointing it at the local copies of three.js and the fonts.
# Usage: ./update.sh path/to/index.html
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
python3 - "$1" "$here/public/index.html" <<'PY'
import re, sys
s = open(sys.argv[1], encoding="utf-8").read()
def swap(pattern, new):
    global s
    s, n = re.subn(pattern, lambda m: new, s)
    if n != 1:
        sys.exit(f"Expected one match for {pattern}, found {n}. Nothing was written.")
swap(r"https://cdn\.jsdelivr\.net/npm/three@0\.180\.0/build/three\.module\.js", "./lib/three.module.min.js")
swap(r"https://fonts\.googleapis\.com/css2\?[^\"]+", "./fonts/fonts.css")
desc = re.search(r'<meta name="claude:search" content="([^"]*)">', s)
if desc:
    s = s.replace(desc[0], f'<meta name="description" content="{desc[1]}">\n<meta name="theme-color" content="#e9b98d">')
# a link a player can click loads nothing by itself, so <a> tags are left out of this check
left = re.findall(r"(?:src|href)=\"https?://[^\"]+|\"https?://[^\"]+\.js", re.sub(r"<a\s[^>]*>", "", s))
if left:
    sys.exit(f"The page still loads from other sites: {left}. Nothing was written.")
open(sys.argv[2], "w", encoding="utf-8").write(s)
PY
echo "Updated public/index.html"
