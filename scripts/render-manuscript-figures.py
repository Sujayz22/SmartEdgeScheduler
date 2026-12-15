"""Render figures for the SmartEdgeScheduler manuscript from saved aggregates."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
FIGURES = ARTIFACTS / "figures"
PRIMARY = ARTIFACTS / "comparisons" / "ieee-extension-reactive-20x200" / "aggregate.json"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 10,
    "axes.titlesize": 12,
    "axes.labelsize": 10,
    "figure.dpi": 160,
    "savefig.dpi": 300,
    "axes.spines.top": False,
    "axes.spines.right": False,
})


def load_primary():
    with PRIMARY.open(encoding="utf-8") as handle:
        data = json.load(handle)
    inference_path = PRIMARY.parent / "paired-inference.json"
    with inference_path.open(encoding="utf-8") as handle:
        inference = json.load(handle)
    counts = {row["seed"]: row for row in inference["perSeed"]}
    for row in data["perSeed"]:
        row["leftPostActionPeriodCount"] = counts[row["seed"]]["leftPostActionCount"]
        row["rightPostActionPeriodCount"] = counts[row["seed"]]["rightPostActionCount"]
    data["postActionObservationCounts"] = inference["postActionObservationCounts"]
    return data


def render_graphical_abstract(data):
    fig, ax = plt.subplots(figsize=(12, 4.9))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5)
    ax.axis("off")

    cards = [
        (0.25, "Edge telemetry", "CPU history\nBattery • temperature", "#E9F2FA"),
        (2.95, "Learned controller", "LSTM predictor\nDQN-style policy + rule gate", "#E8F4EF"),
        (5.65, "Reactive simulator", "IGNORE • RESIZE • MIGRATE\nActions alter later telemetry", "#FFF2DF"),
        (8.35, "Action-aware evaluation", "MAE / RMSE\nCost • safety • post-action error", "#F0EAFE"),
    ]
    for x, title, body, color in cards:
        box = FancyBboxPatch((x, 2.15), 2.35, 1.75,
                             boxstyle="round,pad=0.12,rounding_size=0.12",
                             facecolor=color, edgecolor="#34495E", linewidth=1.1)
        ax.add_patch(box)
        ax.text(x + 1.175, 3.40, title, ha="center", va="center", weight="bold", fontsize=11)
        ax.text(x + 1.175, 2.78, body, ha="center", va="center", linespacing=1.45, fontsize=9.5)
    for x in (2.62, 5.32, 8.02):
        ax.annotate("", xy=(x + 0.23, 3.02), xytext=(x, 3.02),
                    arrowprops={"arrowstyle": "-|>", "lw": 1.5, "color": "#34495E"})
    ax.annotate("", xy=(1.42, 1.60), xytext=(6.82, 1.60),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})
    ax.annotate("", xy=(1.42, 2.06), xytext=(1.42, 1.60),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})
    ax.annotate("", xy=(6.82, 1.60), xytext=(6.82, 2.06),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})
    ax.text(5.28, 0.94,
            f"10 seeds × 200 ticks  |  MAE {data['meanLeftMae']:.4f} vs {data['meanRightMae']:.4f}  |  "
            f"{data['maeWins']['leftWins']}/10 seed wins",
            ha="center", va="center", fontsize=11, weight="bold", color="#183A37")
    ax.text(5.28, 0.42,
            "Reactive simulator evidence only; action mask is not a system-level safety guarantee.",
            ha="center", va="center", fontsize=8.8, color="#5B6573")
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-graphical-abstract.png", bbox_inches="tight")
    plt.close(fig)


def render_paired_metrics(data):
    rows = data["perSeed"]
    seeds = [row["seed"] for row in rows]
    colors = {"main": "#007C91", "baseline": "#E07A3F"}
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.7))
    metrics = [
        ("leftMae", "rightMae", "MAE (CPU percentage points)", data["meanLeftMae"], data["meanRightMae"], data["stdLeftMae"], data["stdRightMae"]),
        ("leftRmse", "rightRmse", "RMSE (CPU percentage points)", data["meanLeftRmse"], data["meanRightRmse"], data["stdLeftRmse"], data["stdRightRmse"]),
    ]
    for ax, (left_key, right_key, label, left_mean, right_mean, left_sd, right_sd) in zip(axes, metrics):
        x = np.array([0, 1])
        for index, row in enumerate(rows):
            ax.plot(x, [row[left_key], row[right_key]], color="#AAB2BD", lw=0.9, alpha=0.72, zorder=1)
            ax.scatter(x[0], row[left_key], color=colors["main"], s=28, zorder=2)
            ax.scatter(x[1], row[right_key], color=colors["baseline"], s=28, zorder=2)
        means = [left_mean, right_mean]
        sds = [left_sd, right_sd]
        ax.errorbar(x, means, yerr=sds, fmt="D", ms=7, capsize=5,
                    color="#172A3A", ecolor="#172A3A", lw=1.5, zorder=4,
                    label="Mean ± SD")
        ax.set_xticks(x, ["Learned controller", "Heuristic baseline"])
        ax.set_ylabel(label)
        ax.set_title(f"{label.split(' ')[0]}: all {len(rows)} paired seeds")
        ax.grid(axis="y", color="#E5E7EB", lw=0.8)
        ax.legend(frameon=False, loc="best")
    fig.suptitle("Forecast error in the reactive simulator", fontsize=14, weight="bold", y=1.02)
    fig.text(0.5, -0.02, "Grey lines pair seed labels; variants share workload innovations, while observed CPU can diverge through action effects.",
             ha="center", fontsize=8.5, color="#5B6573")
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-paired-metrics.png", bbox_inches="tight")
    plt.close(fig)


def render_action_windows(data):
    labels = ["Normal period", "Three ticks after action"]
    main = [data["meanLeftNormalPeriodMae"], data["meanLeftPostActionPeriodMae"]]
    baseline = [data["meanRightNormalPeriodMae"], data["meanRightPostActionPeriodMae"]]
    counts = data["postActionObservationCounts"]
    x = np.arange(2)
    width = 0.34
    fig, ax = plt.subplots(figsize=(8.2, 4.7))
    bars_main = ax.bar(x - width / 2, main, width, color="#007C91", label="Learned controller")
    bars_base = ax.bar(x + width / 2, baseline, width, color="#E07A3F", label="Heuristic baseline")
    main_counts = [len(data["perSeed"]) * 200 - counts["left"], counts["left"]]
    baseline_counts = [len(data["perSeed"]) * 200 - counts["right"], counts["right"]]
    for bar, count in zip(bars_main, main_counts):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.12,
                f"n={count}", ha="center", fontsize=8, color="#34495E")
    for bar, count in zip(bars_base, baseline_counts):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.12,
                f"n={count}", ha="center", fontsize=8, color="#34495E")
    ax.set_xticks(x, labels)
    ax.set_ylabel("MAE (CPU percentage points)")
    ax.set_title("Forecast error depends on recent controller action", weight="bold")
    ax.grid(axis="y", color="#E5E7EB", lw=0.8)
    ax.legend(frameon=False)
    ax.text(0.5, -0.22,
            f"n is pooled across {len(data['perSeed'])} runs. The learned controller generated {data['leftActionCounts']['totals']['MIGRATE']} migration(s).",
            transform=ax.transAxes, ha="center", fontsize=8.2, color="#5B6573")
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-action-windows.png", bbox_inches="tight")
    plt.close(fig)


def main():
    FIGURES.mkdir(parents=True, exist_ok=True)
    data = load_primary()
    render_graphical_abstract(data)
    render_paired_metrics(data)
    render_action_windows(data)
    print(f"Rendered three manuscript figures in {FIGURES}")


if __name__ == "__main__":
    main()
