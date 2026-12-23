import json
from pathlib import Path
from typing import Optional
import numpy as np
import pandas as pd
from fastapi import HTTPException

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUTS_DIR = PROJECT_ROOT / "outputs"


def find_file(folder: str, name: str, ext: str) -> Path:
    path = OUTPUTS_DIR / folder / f"{name}.{ext}"
    bad = any(b in name or b in folder for b in ("/", "\\", ".."))
    if bad or not path.is_file():
        raise HTTPException(status_code=404, detail=f"Not available: {folder}/{name}.{ext}")
    return path


def clean_rows(df: pd.DataFrame):
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.astype(object).where(df.notna(), None)
    return df.to_dict(orient="records")


def read_csv_rows(folder: str, name: str, institution: Optional[str] = None):
    df = pd.read_csv(find_file(folder, name, "csv"), encoding="utf-8-sig")
    if "Unnamed: 0" in df.columns:
        df = df.rename(columns={"Unnamed: 0": "feature"})
    if institution is not None:
        if "Institution" not in df.columns:
            raise HTTPException(status_code=400, detail=f"{folder}/{name}.csv has no Institution column")
        df = df[df["Institution"] == institution]
    return clean_rows(df)


def read_json(folder: str, name: str):
    with open(find_file(folder, name, "json"), encoding="utf-8") as f:
        return json.load(f)


def list_exports():
    result = {}
    for d in sorted(p for p in OUTPUTS_DIR.iterdir() if p.is_dir()):
        csv = sorted(f.stem for f in d.glob("*.csv"))
        js = sorted(f.stem for f in d.glob("*.json"))
        if csv or js:
            result[d.name] = {"csv": csv, "json": js}
    return result