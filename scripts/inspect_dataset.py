
import pandas as pd
from pathlib import Path

# Find all hourly CSV files
folder = Path("dataset/institutions/agg_1_hour")

files = list(folder.rglob("*.csv"))

print("Total CSV files:", len(files))

# Check whether files exist
if len(files) > 0:

    file_path = files[0]

    print("\nSelected file:", file_path)

    # Read CSV
    df = pd.read_csv(file_path)

    print("\nDataset Shape:", df.shape)

    print("\nColumn Names:")
    print(df.columns.tolist())

    print("\nFirst 5 Rows:")
    print(df.head())

else:
    print("No CSV files found. Check folder path.")

print("\nDetailed Dataset Information:")
print(df.info())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nStatistical Summary:")
print(df.describe())

print("\nFirst 10 n_bytes values:")
print(df["n_bytes"].head(10))

from pathlib import Path
import pandas as pd

folder = Path("dataset/institutions/agg_1_hour")

results = []

for file in folder.glob("*.csv"):

    data = pd.read_csv(file)

    results.append({
        "institution": file.stem,
        "total_rows": len(data),
        "missing_values": data.isnull().sum().sum(),
        "missing_hours": data["id_time"].max()
                        - data["id_time"].min()
                        + 1 - len(data),
        "zero_bytes": (data["n_bytes"] == 0).sum(),
        "total_bytes": data["n_bytes"].sum()
    })

summary = pd.DataFrame(results)

summary = summary.sort_values(
    by=["missing_hours", "total_rows"],
    ascending=[True, False]
)

print(summary.to_string(index=False))

summary.to_csv(
    "institution_comparison.csv",
    index=False
)

print("\nComparison saved successfully!")
