"""One-off codemod: convert a screen's static styles to a palette factory.

Usage: python scripts/theme-codemod.py <file> <ComponentName>

It performs three edits:
  1. theme import: drop `colors`, add Palette type + hooks
  2. `const styles = StyleSheet.create({`  ->  factory taking the palette
  3. insert `const styles = useThemedStyles(createStyles);` into the component

Only used while migrating the codebase; kept for reference.
"""
import io
import re
import sys


def main() -> None:
    path, component = sys.argv[1], sys.argv[2]
    src = io.open(path, encoding="utf-8").read()
    original = src

    # 1. theme import
    def fix_import(match: "re.Match[str]") -> str:
        names = [n.strip() for n in match.group(1).split(",")]
        names = [n for n in names if n and n != "colors"]
        lines = []
        if names:
            lines.append("import { %s } from '@/theme';" % ", ".join(names))
        lines.append("import type { Palette } from '@/theme/palettes';")
        lines.append("import { useThemedStyles } from '@/theme/ThemeProvider';")
        return "\n".join(lines)

    src = re.sub(
        r"import \{([^}]*)\} from '@/theme';",
        fix_import,
        src,
        count=1,
    )

    # 2. style factory
    src = src.replace(
        "const styles = StyleSheet.create({",
        "const createStyles = (colors: Palette) =>\n  StyleSheet.create({",
        1,
    )

    # 3. hook inside the component
    marker = re.search(
        r"export default function %s\([^)]*\)\s*\{" % re.escape(component), src
    )
    if not marker:
        raise SystemExit(f"component {component} not found in {path}")
    insert_at = marker.end()
    src = (
        src[:insert_at]
        + "\n  const styles = useThemedStyles(createStyles);"
        + src[insert_at:]
    )

    if src != original:
        io.open(path, "w", encoding="utf-8", newline="\n").write(src)
        print(f"patched {path}")
    else:
        print(f"no change {path}")


if __name__ == "__main__":
    main()
