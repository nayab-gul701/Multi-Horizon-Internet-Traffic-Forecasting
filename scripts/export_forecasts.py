"""Export hourly actual vs XGBoost forecast (saved models, no retraining).
Run from the project root: .\.venv\Scripts\python.exe export_forecasts.py"""
import numpy as np
import pandas as pd
from xgboost import XGBRegressor

clean = pd.read_csv("data/processed/institution_0_clean.csv", parse_dates=["timestamp_utc"])
clean = clean.sort_values("id_time").reset_index(drop=True)
assert (clean["id_time"] == np.arange(len(clean))).all()

y_raw = clean["n_bytes"].to_numpy()
ylog = np.log10(clean["n_bytes_model"].to_numpy())
seg = clean["segment_id"].to_numpy()
hist168 = clean["has_168h_history"].to_numpy().astype(bool)
valid = clean["is_valid_target"].to_numpy().astype(bool)

LAGS = [0, 1, 2, 3, 23, 24, 25, 47, 48, 167, 168]
roll24 = pd.Series(ylog).rolling(24, min_periods=24).mean().to_numpy()
roll168 = pd.Series(ylog).rolling(168, min_periods=168).mean().to_numpy()

def eval_index(split, h):
    T = np.arange(len(clean)); o = T - h
    o_safe = np.where(o >= 0, o, 0)
    in_split = (clean["split"] == split).to_numpy()
    return T[(o >= 0) & in_split & valid & (seg == seg[o_safe]) & hist168[o_safe]]

def build_X(T, h):
    o = T - h
    cols = {f"lag_{k}": ylog[o - k] for k in LAGS}
    cols["roll24"] = roll24[o]
    cols["roll168"] = roll168[o]
    ts = clean["timestamp_utc"].iloc[T]
    cols["hour"] = ts.dt.hour.to_numpy()
    cols["dow"] = ts.dt.dayofweek.to_numpy()
    cols["is_weekend"] = (cols["dow"] >= 5).astype(int)
    return pd.DataFrame(cols, index=T)

# Verified SMAPE from notebooks 07/08; the export must reproduce these.
EXPECTED = {("validation", 1): 13.99, ("validation", 6): 21.77, ("validation", 24): 20.42,
            ("test", 1): 22.31, ("test", 6): 28.61, ("test", 24): 27.37}

parts, ok = [], True
for h in (1, 6, 24):
    model = XGBRegressor()
    model.load_model(f"outputs/models/xgb_univariate_h{h}.json")
    for split in ("validation", "test"):
        T = eval_index(split, h)
        pred = 10 ** model.predict(build_X(T, h)).astype(float)
        actual = y_raw[T]
        s = 100 * np.mean(2 * np.abs(actual - pred) / (np.abs(actual) + np.abs(pred)))
        match = abs(s - EXPECTED[(split, h)]) < 0.006
        ok &= match
        print(f"{split:10s} h={h:2d} n={len(T)} SMAPE={s:.2f} expected={EXPECTED[(split, h)]} {'OK' if match else 'MISMATCH'}")
        parts.append(pd.DataFrame({"split": split, "h": h, "id_time": T,
                                   "timestamp_utc": clean["timestamp_utc"].iloc[T].astype(str).to_numpy(),
                                   "actual": actual, "forecast": pred.round()}))

if ok:
    pd.concat(parts).to_csv("outputs/models/forecast_vs_actual.csv", index=False)
    print("Saved outputs/models/forecast_vs_actual.csv")
else:
    print("Mismatch: nothing saved.")
