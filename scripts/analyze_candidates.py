
import pandas as pd
from pathlib import Path

folder = Path("dataset/institutions/agg_1_hour")

candidates = ["49", "171", "0"]

for institution in candidates:

    df = pd.read_csv(folder / f"{institution}.csv")
    df = df.sort_values("id_time")

    # Find missing time intervals
    gaps = df["id_time"].diff()
    missing_ids = df.loc[gaps > 1, "id_time"] - 1

    # Identify unusually high traffic using IQR
    Q1 = df["n_bytes"].quantile(0.25)
    Q3 = df["n_bytes"].quantile(0.75)
    IQR = Q3 - Q1

    upper_limit = Q3 + 1.5 * IQR
    outliers = df[df["n_bytes"] > upper_limit]

    print("\n================================")
    print("INSTITUTION:", institution)
    print("================================")

    print("Missing intervals:", len(missing_ids))
    print("First missing IDs:", missing_ids.head(10).tolist())

    print("IQR upper limit:", upper_limit)
    print("Potential traffic spikes:", len(outliers))

    print("\nTop 5 traffic values:")
    print(df.nlargest(5, "n_bytes")[["id_time", "n_bytes"]])