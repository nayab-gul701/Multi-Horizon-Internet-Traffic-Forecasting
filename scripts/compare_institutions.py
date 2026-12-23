
import pandas as pd
from pathlib import Path

folder = Path("dataset/institutions/agg_1_hour")

candidates = ["49", "171", "0"]

results = []

for institution in candidates:

    file_path = folder / f"{institution}.csv"
    df = pd.read_csv(file_path)

    df = df.sort_values("id_time")

    results.append({
        "institution": institution,
        "total_rows": len(df),
        "unique_times": df["id_time"].nunique(),
        "duplicate_times": df["id_time"].duplicated().sum(),
        "missing_values": df.isnull().sum().sum(),
        "missing_hours": (
            df["id_time"].max()
            - df["id_time"].min()
            + 1 - df["id_time"].nunique()
        ),
        "mean_bytes": df["n_bytes"].mean(),
        "median_bytes": df["n_bytes"].median(),
        "std_bytes": df["n_bytes"].std(),
        "min_bytes": df["n_bytes"].min(),
        "max_bytes": df["n_bytes"].max(),
        "zero_bytes": (df["n_bytes"] == 0).sum()
    })

comparison = pd.DataFrame(results)

print("\n===== DETAILED INSTITUTION COMPARISON =====")
print(comparison.to_string(index=False))

comparison.to_csv(
    "detailed_institution_comparison.csv",
    index=False
)

print("\nDetailed comparison saved!")
