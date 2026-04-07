import os
import tempfile
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
MPLCONFIGDIR = Path(tempfile.gettempdir()) / "smart-edge-scheduler-mpl"
MPLCONFIGDIR.mkdir(exist_ok=True)
os.environ["MPLCONFIGDIR"] = str(MPLCONFIGDIR)

import matplotlib.pyplot as plt
import pandas as pd

METRICS_FILE = PROJECT_ROOT / "metrics.csv"


def main() -> None:
    if not METRICS_FILE.exists():
        raise FileNotFoundError("metrics.csv not found. Run the controller first to generate logs.")

    df = pd.read_csv(METRICS_FILE)

    plt.figure(figsize=(10, 5))
    plt.plot(df["cpu"], label="CPU")
    plt.plot(df["predicted"], label="Predicted")
    plt.legend()
    plt.title("CPU vs Prediction")
    plt.xlabel("Tick")
    plt.ylabel("Usage")
    plt.tight_layout()
    plt.savefig("cpu_vs_pred.png")
    plt.close()

    plt.figure(figsize=(10, 5))
    plt.plot(df["battery"], color="green")
    plt.title("Battery over Time")
    plt.xlabel("Tick")
    plt.ylabel("Battery")
    plt.tight_layout()
    plt.savefig("battery.png")
    plt.close()


if __name__ == "__main__":
    main()
