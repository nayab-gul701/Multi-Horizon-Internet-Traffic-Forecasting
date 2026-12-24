"""Save every API response the dashboard needs as a JSON file (for static hosting)."""
import json, re, sys
from pathlib import Path
from urllib.parse import urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient
from backend.main import app
from backend.reader import OUTPUTS_DIR, list_exports
import pandas as pd

OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "api-data"
client = TestClient(app)


def save(path, params=None):
    query = urlencode(sorted((params or {}).items()))
    key = path.strip("/") + ("?" + query if query else "")
    name = re.sub(r"[^A-Za-z0-9_-]", "_", key) + ".json"   # same rule as src/api.js
    r = client.get(path, params=params)
    r.raise_for_status()
    (OUT / name).write_text(r.text, encoding="utf-8")


OUT.mkdir(parents=True, exist_ok=True)
for folder, files in ((k, v) for k, v in list_exports().items() if k != 'institution_comparison'):
    for name in files["json"]:
        if not name.startswith("xgb_"):          # model weights, not used by the dashboard
            save(f"/{folder}/json/{name}")
    for name in files["csv"]:
        save(f"/{folder}/{name}")
        df = pd.read_csv(OUTPUTS_DIR / folder / f"{name}.csv", encoding="utf-8-sig")
        if "Institution" in df.columns:
            for inst in df["Institution"].dropna().unique():
                save(f"/{folder}/{name}", {"institution": inst})

for split in ("validation", "test"):
    save("/models/comparison", {"split": split})
for group in ("all", "seg1", "seg23"):
    save("/models/comparison", {"split": "test", "group": group})

print(len(list(OUT.glob("*.json"))), "files saved to", OUT)
