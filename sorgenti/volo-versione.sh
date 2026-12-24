#!/bin/sh
# cambia la versione dei file del volo, cosi' il visore non usa quelli vecchi
cd "$(dirname "$0")/../tempo"
sed -i -E "s#(antico\.js|passi\.js|volo\.js|cernobyl\.js|luoghi\.js|mappe\.work\.js|earcut\.js)(\?v=[a-z0-9]+)?\"#\1?v=$1\"#g" index.html volo.js mappe.work.js
