import os
import tempfile
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
MPLCONFIGDIR = Path(tempfile.gettempdir()) / "smart-edge-scheduler-mpl"
MPLCONFIGDIR.mkdir(exist_ok=True)
os.environ["MPLCONFIGDIR"] = str(MPLCONFIGDIR)

import matplotlib.pyplot as plt
import pandas as pd

METRICS_FILE = Path(os.environ.get("PLOT_METRICS_PATH", str(PROJECT_ROOT / "metrics.csv"))).resolve()
OUTPUT_DIR = Path(os.environ.get("PLOT_OUTPUT_DIR", str(PROJECT_ROOT))).resolve()


def main() -> None:
    if not METRICS_FILE.exists():
        raise FileNotFoundError("metrics.csv not found. Run the controller first to generate logs.")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(METRICS_FILE)

    plt.figure(figsize=(10, 5))
    plt.plot(df["cpu"], label="CPU")
    plt.plot(df["predicted"], label="Predicted")
    plt.legend()
    plt.title("CPU vs Prediction")
    plt.xlabel("Tick")
    plt.ylabel("Usage")
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / "cpu_vs_pred.png")
    plt.close()

    plt.figure(figsize=(10, 5))
    plt.plot(df["battery"], color="green")
    plt.title("Battery over Time")
    plt.xlabel("Tick")
    plt.ylabel("Battery")
    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / "battery.png")
    plt.close()


if __name__ == "__main__":
    main()
