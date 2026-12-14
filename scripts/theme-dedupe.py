"""Remove duplicated hook lines left by running the codemod twice."""
import io
import re
import sys

DEDUPE = [
    "  const theme = useTheme();",
    "  const styles = useThemedStyles(createStyles);",
]


def main() -> None:
    for path in sys.argv[1:]:
        src = io.open(path, encoding="utf-8").read()
        original = src
        for line in DEDUPE:
            doubled = line + "\n" + line
            while doubled in src:
                src = src.replace(doubled, line)
        if src != original:
            io.open(path, "w", encoding="utf-8", newline="\n").write(src)
            print(f"deduped {path}")


if __name__ == "__main__":
    main()
