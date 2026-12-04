#!/bin/sh
# usage: run.sh "query" out.json
chromium --headless=new --disable-gpu --no-sandbox --run-all-compositor-stages-before-draw --virtual-time-budget=${B:-40000} --window-size=1440,${H:-560} --dump-dom "file://$(dirname "$(readlink -f "$0")")/stack.html?$1" 2>/dev/null | python3 -I -c "
import sys,re,html,json
d=sys.stdin.read();m=re.search(r'<pre id=\"REPORT\">(.*?)</pre>',d,re.S)
print(m.group(1) if m else 'NOREPORT '+d[-300:])" > $2
