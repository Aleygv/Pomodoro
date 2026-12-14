"""Drop the unused useTheme import from files that only need useThemedStyles."""
import io
import sys

OLD = "import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';"
NEW = "import { useThemedStyles } from '@/theme/ThemeProvider';"

for path in sys.argv[1:]:
    src = io.open(path, encoding="utf-8").read()
    if "useTheme(" in src:
        print(f"kept {path} (still uses useTheme)")
        continue
    if OLD in src:
        io.open(path, "w", encoding="utf-8", newline="\n").write(src.replace(OLD, NEW, 1))
        print(f"fixed {path}")
