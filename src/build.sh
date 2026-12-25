#!/bin/bash
# joins the source parts into one readable index.html
cd "$(dirname "$0")"
export LC_ALL=C
mkdir -p ../pub
{ cat 00-head.html; echo '<script type="module">'; cat [0-9][0-9]*-*.js; echo '</script></body></html>'; } > ../pub/index.html
