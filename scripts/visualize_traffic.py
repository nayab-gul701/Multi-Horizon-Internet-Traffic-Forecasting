
import pandas as pd
import matplotlib.pyplot as plt
from pathlib import Path

folder = Path("dataset/institutions/agg_1_hour")

candidates = ["49", "171", "0"]

for institution in candidates:

    df = pd.read_csv(folder / f"{institution}.csv")
    df = df.sort_values("id_time")

    # Calculate all missing time IDs
    expected = set(range(
        int(df["id_time"].min()),
        int(df["id_time"].max()) + 1
    ))

    missing = expected - set(df["id_time"])

    print(f"\nInstitution {institution}")
    print("Exact missing hours:", len(missing))

    # Plot traffic
    plt.figure(figsize=(12, 5))

    plt.plot(
        df["id_time"],
        df["n_bytes"],
        linewidth=0.7
    )

    plt.yscale("log")
    plt.title(f"Hourly Internet Traffic - Institution {institution}")
    plt.xlabel("Time ID")
    plt.ylabel("n_bytes (log scale)")
    plt.grid(True, alpha=0.3)

    plt.tight_layout()
    plt.savefig(f"traffic_institution_{institution}.png")
    plt.show()

print("\nAll traffic graphs generated!")