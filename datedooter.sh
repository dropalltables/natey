#!/bin/bash
# Sets a post's front matter date to now.
# Usage: ./datedooter.sh <post-name>    (e.g. ./datedooter.sh email-is-hard)
set -euo pipefail

if [ $# -ne 1 ]; then
  echo "usage: $0 <post-name>" >&2
  exit 1
fi

file="content/words/$1.md"
if [ ! -f "$file" ]; then
  echo "error: $file not found" >&2
  exit 1
fi

# The date line must be inside the front matter, which starts on line 1 and ends at the next +++.
if ! sed -n '2,/^+++$/p' "$file" | grep -q '^date = '; then
  echo "error: no date line in the front matter of $file" >&2
  exit 1
fi

timestamp=$(date +%Y-%m-%dT%H:%M:%S%z | sed -E 's/([+-][0-9]{2})([0-9]{2})$/\1:\2/')
sed -i.bak -E "2,/^\+\+\+$/ s/^date = .*/date = \"$timestamp\"/" "$file"
rm "$file.bak"
echo "$file: date = \"$timestamp\""
