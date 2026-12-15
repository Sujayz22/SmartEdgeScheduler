"""Render figures for the SmartEdgeScheduler manuscript from saved aggregates and reports."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import FancyBboxPatch


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
FIGURES = ARTIFACTS / "figures"
FACTORIAL = ARTIFACTS / "comparisons" / "publication-factorial-20x200" / "report.json"
STRESS = ARTIFACTS / "comparisons" / "publication-action-conditioned-stress-10x200" / "report.json"
CODEF = ARTIFACTS / "comparisons" / "publication-codef-25x200" / "report.json"
KIND_SUITE = ARTIFACTS / "reproduction" / "kind-benchmark-suite" / "suite-summary.json"
RUNS = ARTIFACTS / "runs"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 9.5,
    "axes.titlesize": 11,
    "axes.labelsize": 9.5,
    "figure.dpi": 160,
    "savefig.dpi": 300,
    "axes.spines.top": False,
    "axes.spines.right": False,
})


def read_json(path: Path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def render_graphical_abstract(factorial, codef):
    fig, ax = plt.subplots(figsize=(12, 4.9))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5)
    ax.axis("off")

    cards = [
        (0.25, "Edge telemetry", "CPU & action history\nModeled battery • temp", "#E9F2FA"),
        (2.95, "Adaptive controller", "Action-conditioned LSTM\nDQN policy + safety mask", "#E8F4EF"),
        (5.65, "Closed-loop evaluation", "20-seed synthetic traces\n25-window CODEF replay", "#FFF2DF"),
        (8.35, "Causal & safety audit", "1-step-ahead causal MAE\nPost-action • cost • thermal", "#F0EAFE"),
    ]
    for x, title, body, color in cards:
        box = FancyBboxPatch((x, 2.15), 2.35, 1.75,
                             boxstyle="round,pad=0.12,rounding_size=0.12",
                             facecolor=color, edgecolor="#34495E", linewidth=1.1)
        ax.add_patch(box)
        ax.text(x + 1.175, 3.40, title, ha="center", va="center", weight="bold", fontsize=10.8)
        ax.text(x + 1.175, 2.78, body, ha="center", va="center", linespacing=1.45, fontsize=9.2)
    for x in (2.62, 5.32, 8.02):
        ax.annotate("", xy=(x + 0.23, 3.02), xytext=(x, 3.02),
                    arrowprops={"arrowstyle": "-|>", "lw": 1.5, "color": "#34495E"})
    ax.annotate("", xy=(1.42, 1.60), xytext=(6.82, 1.60),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})
    ax.annotate("", xy=(1.42, 2.06), xytext=(1.42, 1.60),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})
    ax.annotate("", xy=(6.82, 1.60), xytext=(6.82, 2.06),
                arrowprops={"arrowstyle": "-|>", "lw": 1.2, "color": "#52796F"})

    ac = factorial["aggregates"]["action_conditioned"]
    base = factorial["aggregates"]["baseline"]
    vs_base = next(r for r in factorial["pairedVsBaseline"] if r["variant"] == "action_conditioned")
    c_ac = codef["active11"]["aggregates"]["action_conditioned"]
    c_base = codef["active11"]["aggregates"]["baseline"]
    ax.text(5.95, 0.94,
            f"20 seeds × 200 ticks: Causal MAE {ac['meanCausalMae']:.2f} vs {base['meanCausalMae']:.2f} ({vs_base['causalMaeVsRef']['wins']}/20 wins)  |  "
            f"CODEF active: {c_ac['meanCausalMae']:.2f} vs {c_base['meanCausalMae']:.2f}",
            ha="center", va="center", fontsize=10.2, weight="bold", color="#183A37")
    ax.text(5.95, 0.42,
            "Semi-synthetic and reactive-simulator evidence; Kind test verifies integration mechanics only, not cluster policy superiority.",
            ha="center", va="center", fontsize=8.5, color="#5B6573")
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-graphical-abstract.png", bbox_inches="tight")
    plt.close(fig)


def render_paired_metrics(factorial):
    order = [
        ("action_conditioned", "AC-LSTM + DQN", "#006D77"),
        ("main", "LSTM + DQN", "#008B9A"),
        ("hpa_like", "MA + Threshold", "#7D8597"),
        ("ma_dqn", "MA + DQN", "#5C677D"),
        ("predictor_only", "LSTM + Heuristic", "#979DAC"),
        ("baseline", "MA + Heuristic", "#E07A3F"),
        ("no_action", "MA + No-action", "#B56576"),
    ]
    agg = factorial["aggregates"]
    labels = [lbl for _, lbl, _ in order]
    means = [agg[k]["meanCausalMae"] for k, _, _ in order]
    sds = [agg[k]["sdCausalMae"] for k, _, _ in order]
    costs = [agg[k]["meanInterventionCost"] for k, _, _ in order]
    colors = [c for _, _, c in order]

    fig, axes = plt.subplots(1, 2, figsize=(11.2, 4.6))
    y = np.arange(len(order))
    axes[0].barh(y, means, xerr=sds, color=colors, capsize=3.5, alpha=0.92, height=0.62)
    axes[0].set_yticks(y, labels)
    axes[0].invert_yaxis()
    axes[0].set_xlabel("Strictly Causal 1-Step MAE (CPU percentage points)")
    axes[0].set_title("20-Seed Factorial Ablation & Controls")
    axes[0].grid(axis="x", color="#E5E7EB", lw=0.8)
    for idx, (m, c) in enumerate(zip(means, costs)):
        axes[0].text(m + sds[idx] + 0.14, idx, f"{m:.2f} (cost {c:.1f})", va="center", fontsize=8.0, color="#2B2D42")
    axes[0].set_xlim(0, max(m + s for m, s in zip(means, sds)) + 3.0)

    # Panel B: paired per-seed causal MAE for action_conditioned, main, baseline
    seeds = factorial["seeds"]
    ac_vals, main_vals, base_vals = [], [], []
    import csv
    for s in seeds:
        def causal_mae(run_name):
            rows = list(csv.DictReader((RUNS / run_name / "metrics.csv").open(encoding="utf-8")))
            errs = []
            for i in range(1, len(rows)):
                prev = rows[i - 1].get("postDecisionPredicted") or rows[i - 1]["predicted"]
                errs.append(abs(float(rows[i]["cpu"]) - float(prev)))
            return sum(errs) / len(errs)
        ac_vals.append(causal_mae(f"pub-factorial-20x200-seed-{s}-action_conditioned"))
        main_vals.append(causal_mae(f"ieee-extension-reactive-20x200-seed-{s}-main"))
        base_vals.append(causal_mae(f"ieee-extension-reactive-20x200-seed-{s}-baseline"))

    x = np.array([0, 1, 2])
    for ac_v, m_v, b_v in zip(ac_vals, main_vals, base_vals):
        axes[1].plot(x, [ac_v, m_v, b_v], color="#B0B7C3", lw=0.85, alpha=0.72, zorder=1)
        axes[1].scatter(0, ac_v, color="#006D77", s=24, zorder=2)
        axes[1].scatter(1, m_v, color="#008B9A", s=24, zorder=2)
        axes[1].scatter(2, b_v, color="#E07A3F", s=24, zorder=2)
    axes[1].errorbar(
        x,
        [agg["action_conditioned"]["meanCausalMae"], agg["main"]["meanCausalMae"], agg["baseline"]["meanCausalMae"]],
        yerr=[agg["action_conditioned"]["sdCausalMae"], agg["main"]["sdCausalMae"], agg["baseline"]["sdCausalMae"]],
        fmt="D", ms=6.5, capsize=5, color="#172A3A", ecolor="#172A3A", lw=1.4, zorder=4, label="Mean ± SD"
    )
    axes[1].set_xticks(x, ["AC-LSTM+DQN", "LSTM+DQN", "MA+Heuristic"])
    axes[1].set_ylabel("Causal 1-Step MAE (CPU percentage points)")
    axes[1].set_title("Paired Seed Trajectories (20/20 AC wins vs. Baseline)")
    axes[1].grid(axis="y", color="#E5E7EB", lw=0.8)
    axes[1].legend(frameon=False, loc="upper left")

    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-paired-metrics.png", bbox_inches="tight")
    plt.close(fig)


def render_action_windows(factorial, stress):
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.4))
    panels = [
        (axes[0], factorial["aggregates"], "Normal Load (20 seeds, 200 ticks/run)"),
        (axes[1], stress["aggregates"], "Migration Stress (10 seeds, 200 ticks/run)"),
    ]
    variants = [
        ("baseline", "Heuristic baseline", "#E07A3F"),
        ("main", "LSTM + DQN (uncond.)", "#008B9A"),
        ("action_conditioned", "AC-LSTM + DQN", "#006D77"),
    ]
    x = np.arange(2)
    width = 0.25

    for ax, agg, title in panels:
        for idx, (key, label, color) in enumerate(variants):
            vals = [agg[key]["meanCausalNormalMae"], agg[key]["meanCausalPostActionMae"]]
            offset = (idx - 1) * width
            bars = ax.bar(x + offset, vals, width, color=color, label=label)
            for b, v in zip(bars, vals):
                ax.text(b.get_x() + b.get_width() / 2, v + 0.18, f"{v:.2f}", ha="center", fontsize=7.6, color="#2B2D42")
        ax.set_xticks(x, ["Normal ticks", "Post-action (3 ticks)"])
        ax.set_ylabel("Causal 1-Step MAE (CPU pp)")
        ax.set_title(title)
        ax.grid(axis="y", color="#E5E7EB", lw=0.8)
        ax.set_ylim(0, max(agg["baseline"]["meanCausalPostActionMae"], agg["main"]["meanCausalPostActionMae"]) + 2.6)
    axes[0].legend(frameon=False, fontsize=8.2, loc="upper left")
    fig.suptitle("Action Conditioning Reduces Causal Post-Action Forecast Error", fontsize=12.2, weight="bold", y=1.02)
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-action-windows.png", bbox_inches="tight")
    plt.close(fig)


def render_codef_replay(codef):
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.2))
    variants = [
        ("action_conditioned", "AC-LSTM+DQN", "#006D77"),
        ("main", "LSTM+DQN", "#008B9A"),
        ("baseline", "MA+Heuristic", "#E07A3F"),
        ("hpa_like", "MA+Threshold", "#7D8597"),
        ("no_action", "MA+No-action", "#B56576"),
    ]
    regimes = [
        ("active11", "Active Bursty Windows (n=11)"),
        ("lowLoad14", "Low-Load Windows (n=14)"),
    ]
    x = np.arange(len(variants))
    for ax, (r_key, title) in zip(axes, regimes):
        agg = codef[r_key]["aggregates"]
        vals = [agg[k]["meanCausalMae"] for k, _, _ in variants]
        sds = [agg[k]["sdCausalMae"] for k, _, _ in variants]
        colors = [c for _, _, c in variants]
        bars = ax.bar(x, vals, yerr=sds, capsize=3.5, color=colors, width=0.58)
        for b, v, s in zip(bars, vals, sds):
            ax.text(b.get_x() + b.get_width() / 2, v + s + 0.35, f"{v:.2f}", ha="center", fontsize=8.0, color="#2B2D42")
        ax.set_xticks(x, [lbl for _, lbl, _ in variants], rotation=18, ha="right")
        ax.set_ylabel("Causal 1-Step MAE (CPU pp)")
        ax.set_title(title)
        ax.grid(axis="y", color="#E5E7EB", lw=0.8)
        ax.set_ylim(0, max(v + s for v, s in zip(vals, sds)) + 2.5)
    fig.suptitle("CODEF Experiment 3 Trace Replay (25 Non-Overlapping 200-Tick Windows)", fontsize=12, weight="bold", y=1.02)
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-codef-replay.png", bbox_inches="tight")
    plt.close(fig)


def render_kind_benchmark(kind_data):
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.1))
    policies = [
        ("default", "Default kube-scheduler", "#7D8597"),
        ("static_greedy", "Static Greedy (Evict only)", "#E07A3F"),
        ("smartedge", "SmartEdge (LSTM + /resize + Intent)", "#006D77"),
    ]
    scenarios = [
        ("cpu_burst_resize", "CPU Burst (3 replicas, 150m cap)"),
        ("latency_asymmetry_reschedule", "Network Asymmetry (tc netem 65ms)"),
    ]
    rows = {(r["scenario"], r["policy"]): r for r in kind_data["summary"]}
    x = np.arange(len(policies))
    for ax, (s_key, title) in zip(axes, scenarios):
        vals = [rows[(s_key, p_key)]["postAdaptP95Mean"] for p_key, _, _ in policies]
        sds = [rows[(s_key, p_key)]["postAdaptP95Sd"] for p_key, _, _ in policies]
        viols = [rows[(s_key, p_key)]["postAdaptSloViolRateMean"] * 100 for p_key, _, _ in policies]
        colors = [c for _, _, c in policies]
        bars = ax.bar(x, vals, yerr=sds, capsize=4, color=colors, width=0.52)
        ax.axhline(80, color="#C1121F", ls="--", lw=1.2, label="80 ms SLO target")
        for b, v, s, vio in zip(bars, vals, sds, viols):
            ax.text(b.get_x() + b.get_width() / 2, v + s + 10, f"{v:.1f} ms\n({vio:.1f}% SLO viol.)", ha="center", fontsize=7.8, color="#2B2D42")
        ax.set_xticks(x, ["Default", "Static Greedy", "SmartEdge"])
        ax.set_ylabel("Post-Adaptation p95 Latency (ms)")
        ax.set_title(title)
        ax.grid(axis="y", color="#E5E7EB", lw=0.8)
        ax.set_ylim(0, max(v + s for v, s in zip(vals, sds)) + 85)
    axes[0].legend(frameon=False, loc="upper right", fontsize=8.2)
    fig.suptitle("Four-Node Kind Cluster Validation (3 Matched Trials per Policy; Kubernetes v1.37.0)", fontsize=11.5, weight="bold", y=1.02)
    fig.tight_layout()
    fig.savefig(FIGURES / "manuscript-kind-benchmark.png", bbox_inches="tight")
    plt.close(fig)


def main():
    FIGURES.mkdir(parents=True, exist_ok=True)
    factorial = read_json(FACTORIAL)
    stress = read_json(STRESS)
    codef = read_json(CODEF)
    render_graphical_abstract(factorial, codef)
    render_paired_metrics(factorial)
    render_action_windows(factorial, stress)
    render_codef_replay(codef)
    if KIND_SUITE.exists():
        render_kind_benchmark(read_json(KIND_SUITE))
        print(f"Rendered five manuscript figures in {FIGURES}")
    else:
        print(f"Rendered four manuscript figures in {FIGURES}")


if __name__ == "__main__":
    main()
