"""Insert the HUD panel frame into themed panels, and import it.

Adds `<PanelFrame />` as the first child of every `styles.panel` container and
ensures the import exists. Idempotent.
"""
import io
import sys

IMPORT = "import { PanelFrame } from '@/components/cyber/PanelFrame';"

for path in sys.argv[1:]:
    src = io.open(path, encoding="utf-8").read()
    if "<PanelFrame />" in src:
        print(f"already framed {path}")
        continue

    needle = '<View style={styles.panel}>'
    if needle not in src:
        print(f"no panel in {path}")
        continue

    src = src.replace(needle, needle + "\n            <PanelFrame />")

    if IMPORT not in src:
        anchor = "import { SectionHeader } from '@/components/ui/SectionHeader';"
        if anchor in src:
            src = src.replace(anchor, IMPORT + "\n" + anchor, 1)
        else:
            src = src.replace("import { Screen }", IMPORT + "\nimport { Screen }", 1)

    io.open(path, "w", encoding="utf-8", newline="\n").write(src)
    print(f"framed {path}")
