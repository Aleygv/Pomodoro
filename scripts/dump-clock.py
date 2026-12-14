import io
import re
import sys

path = sys.argv[1]
text = io.open(path, encoding="utf-8").read()
match = re.search(r'<node[^>]*text="\d\d:\d\d"[^>]*>', text)
if not match:
    print("no clock node")
else:
    print(match.group(0)[:400])
