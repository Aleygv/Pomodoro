"""Square off large radii in HUD themes.

Cyberpunk cuts corners, so big rounded panels look out of place next to the
chamfer notches. Pill radii stay: they belong to icon buttons and chips.
"""
import io
import sys

PAIRS = [
    ("borderRadius: radius.lg,", "borderRadius: colors.hud ? colors.cardRadius : radius.lg,"),
    ("borderRadius: radius.xl,", "borderRadius: colors.hud ? colors.cardRadius : radius.xl,"),
]

for path in sys.argv[1:]:
    src = io.open(path, encoding="utf-8").read()
    if "const createStyles = (colors: Palette)" not in src:
        print(f"skip {path} (no palette factory)")
        continue
    original = src
    for old, new in PAIRS:
        if new in src:
            continue
        src = src.replace(old, new)
    if src != original:
        io.open(path, "w", encoding="utf-8", newline="\n").write(src)
        print(f"squared {path}")
