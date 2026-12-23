import sys
from pathlib import Path

folder = Path(sys.argv[1])
for f in sorted(folder.glob("*.csv")):
    with open(f, encoding="utf-8-sig") as fh:
        print(f.name)
        print("   ", fh.readline().strip())