"""Second pass of the theme codemod.

After the first pass moved styles into a palette factory, JSX still references
the old static `colors` object. This pass:
  * renames `colors.` to `theme.` in everything above the style factory
  * adds `const theme = useTheme();` to components that now need it
  * adds `const styles = useThemedStyles(createStyles);` to secondary components
  * makes sure the import block exports `useTheme` too

Usage: python scripts/theme-codemod2.py <file> [SecondaryComponent...]
"""
import io
import re
import sys

FACTORY = "const createStyles = (colors: Palette)"


def main() -> None:
    path = sys.argv[1]
    secondary = sys.argv[2:]

    src = io.open(path, encoding="utf-8").read()
    head, sep, tail = src.partition(FACTORY)
    if not sep:
        raise SystemExit(f"no style factory in {path}")

    head = head.replace("colors.", "theme.")

    # Ensure the hook imports are present.
    head = head.replace(
        "import { useThemedStyles } from '@/theme/ThemeProvider';",
        "import { useTheme, useThemedStyles } from '@/theme/ThemeProvider';",
    )

    # Main component: add `const theme = useTheme();` right after its signature.
    def add_theme(match: "re.Match[str]") -> str:
        body = match.group(0)
        if "const theme = useTheme();" in body:
            return body
        return body + "\n  const theme = useTheme();"

    head = re.sub(
        r"export default function \w+\([^)]*\)\s*\{",
        add_theme,
        head,
        count=1,
    )

    # Secondary components declared in the same file need both hooks.
    for name in secondary:
        pattern = r"function %s\([\s\S]*?\)\s*\{" % re.escape(name)

        def add_hooks(match: "re.Match[str]") -> str:
            body = match.group(0)
            extra = ""
            if "const theme = useTheme();" not in body:
                extra += "\n  const theme = useTheme();"
            if "const styles = useThemedStyles(createStyles);" not in body:
                extra += "\n  const styles = useThemedStyles(createStyles);"
            return body + extra

        head = re.sub(pattern, add_hooks, head, count=1)

    io.open(path, "w", encoding="utf-8", newline="\n").write(head + sep + tail)
    print(f"patched {path}")


if __name__ == "__main__":
    main()
