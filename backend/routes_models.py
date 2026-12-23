from typing import Optional
import pandas as pd
from fastapi import APIRouter, HTTPException
from backend.reader import find_file, clean_rows

router = APIRouter(prefix="/models", tags=["models"])

GROUPS = {
    "all": "all segments",
    "seg1": "segment 1 (no restart)",
    "seg23": "segments 2+3 (restart)",
}


@router.get("/comparison")
def comparison(split: Optional[str] = None, group: Optional[str] = None,
               model: Optional[str] = None, horizon: Optional[int] = None):
    df = pd.read_csv(find_file("models", "final_comparison", "csv"), encoding="utf-8-sig")
    df["horizon"] = df["horizon"].fillna(df["h"]).astype(int)
    df["n_targets"] = df["n_targets"].fillna(df["n"]).astype(int)
    df = df.drop(columns=["h", "n"])
    if split is not None:
        df = df[df["split"] == split]
    if group is not None:
        if group not in GROUPS:
            raise HTTPException(status_code=400, detail=f"group must be one of {list(GROUPS)}")
        df = df[df["group"] == GROUPS[group]]
    if model is not None:
        df = df[df["model"] == model]
    if horizon is not None:
        df = df[df["horizon"] == horizon]
    return {"source": "outputs/models/final_comparison.csv",
            "group_names": GROUPS, "rows": clean_rows(df)}