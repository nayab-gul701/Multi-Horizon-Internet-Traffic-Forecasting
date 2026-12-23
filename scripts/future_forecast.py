import numpy as np, pandas as pd
from xgboost import XGBRegressor

c = pd.read_csv("data/processed/institution_0_clean.csv", parse_dates=["timestamp_utc"])
c = c.sort_values("id_time").reset_index(drop=True)
y = np.log10(c["n_bytes_model"].to_numpy())
LAGS = [0, 1, 2, 3, 23, 24, 25, 47, 48, 167, 168]
r24 = pd.Series(y).rolling(24, min_periods=24).mean().to_numpy()
r168 = pd.Series(y).rolling(168, min_periods=168).mean().to_numpy()
n, last = len(c), c["timestamp_utc"].iloc[-1]
out = []
for h in (1, 6, 24):
    m = XGBRegressor()
    m.load_model(f"outputs/models/xgb_univariate_h{h}.json")
    o = np.arange(n - h, n)
    assert c["has_168h_history"].iloc[o].astype(bool).all()
    ts = pd.Series(last + pd.to_timedelta(np.arange(1, h + 1), unit="h"))
    X = {f"lag_{k}": y[o - k] for k in LAGS}
    X.update(roll24=r24[o], roll168=r168[o], hour=ts.dt.hour.to_numpy(), dow=ts.dt.day_of_week.to_numpy())
    X["is_weekend"] = (X["dow"] >= 5).astype(int)
    pred = 10 ** m.predict(pd.DataFrame(X)).astype(float)
    out.append(pd.DataFrame({"h": h, "timestamp_utc": ts.astype(str), "forecast": pred.round()}))
pd.concat(out).to_csv("outputs/models/future_forecast.csv", index=False)
print("Saved future_forecast.csv")
