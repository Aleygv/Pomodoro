"""Insert PanelFrame into specific styled containers in a file."""
import io
import sys

IMPORT = "import { PanelFrame } from '@/components/cyber/PanelFrame';"

path = sys.argv[1]
needles = sys.argv[2:]

src = io.open(path, encoding="utf-8").read()

changed = False
for needle in needles:
    opening = f"<View style={{styles.{needle}}}>"
    if opening not in src:
        print(f"skip {needle}")
        continue
    if f"<View style={{styles.{needle}}}>\n            <PanelFrame />" in src:
        print(f"already {needle}")
        continue
    src = src.replace(opening, opening + "\n            <PanelFrame />")
    changed = True
    print(f"framed {needle}")

if changed and IMPORT not in src:
    src = src.replace("import { Screen }", IMPORT + "\nimport { Screen }", 1)

io.open(path, "w", encoding="utf-8", newline="\n").write(src)
