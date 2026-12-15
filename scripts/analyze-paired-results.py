"""Compute paired-seed inference and action-window denominators for a run bundle."""

import json
import math
import os
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LABEL = os.environ.get("COMPARISON_LABEL", "ieee-final-reactive-10x200")
COMPARISONS = ROOT / "artifacts" / "comparisons"
BUNDLE = COMPARISONS / LABEL


def student_pdf(x, degrees):
    return math.exp(
        math.lgamma((degrees + 1) / 2)
        - math.lgamma(degrees / 2)
        - 0.5 * math.log(degrees * math.pi)
        - ((degrees + 1) / 2) * math.log1p(x * x / degrees)
    )


def student_cdf(x, degrees):
    if x == 0:
        return 0.5
    sign = 1 if x > 0 else -1
    end = abs(x)
    # Composite Simpson integration is ample for the small df and x range used here.
    intervals = 4000
    step = end / intervals
    total = student_pdf(0, degrees) + student_pdf(end, degrees)
    total += 4 * sum(student_pdf(i * step, degrees) for i in range(1, intervals, 2))
    total += 2 * sum(student_pdf(i * step, degrees) for i in range(2, intervals, 2))
    area = total * step / 3
    return 0.5 + sign * area


def student_quantile(probability, degrees):
    low, high = 0.0, 100.0
    for _ in range(60):
        middle = (low + high) / 2
        if student_cdf(middle, degrees) < probability:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


aggregate = read_json(BUNDLE / "aggregate.json")
paired = []
left_post_count = 0
right_post_count = 0
for seed in aggregate["seeds"]:
    comparison = read_json(COMPARISONS / f"{LABEL}-seed-{seed}" / "comparison.json")
    left_summary = read_json(ROOT / "artifacts" / "runs" / comparison["leftRun"] / "manifest.json")["summary"]
    right_summary = read_json(ROOT / "artifacts" / "runs" / comparison["rightRun"] / "manifest.json")["summary"]
    paired.append({
        "seed": seed,
        "leftMae": left_summary["predictionMae"],
        "rightMae": right_summary["predictionMae"],
        "maeImprovement": right_summary["predictionMae"] - left_summary["predictionMae"],
        "leftRmse": left_summary["predictionRmse"],
        "rightRmse": right_summary["predictionRmse"],
        "leftPostActionCount": left_summary.get("postActionPeriodCount", 0),
        "rightPostActionCount": right_summary.get("postActionPeriodCount", 0),
    })
    left_post_count += paired[-1]["leftPostActionCount"]
    right_post_count += paired[-1]["rightPostActionCount"]

improvements = [row["maeImprovement"] for row in paired]
n = len(improvements)
mean = sum(improvements) / n
sd = math.sqrt(sum((value - mean) ** 2 for value in improvements) / (n - 1)) if n > 1 else 0.0
critical = student_quantile(0.975, n - 1) if n > 1 else None
ci = [mean - critical * sd / math.sqrt(n), mean + critical * sd / math.sqrt(n)] if critical else None
positive = sum(value > 0 for value in improvements)
negative = sum(value < 0 for value in improvements)
ties = n - positive - negative
non_ties = positive + negative
sign_p = min(1.0, 2 * sum(math.comb(non_ties, k) for k in range(min(positive, negative) + 1)) / (2**non_ties)) if non_ties else 1.0

result = {
    "comparisonLabel": LABEL,
    "leftVariant": aggregate["leftVariant"],
    "rightVariant": aggregate["rightVariant"],
    "pairedSeeds": n,
    "maeImprovementDefinition": "right MAE minus left MAE; positive favors left",
    "meanMaeImprovement": mean,
    "sdMaeImprovement": sd,
    "pairedT95CI": ci,
    "pairedT95CriticalValue": critical,
    "exactTwoSidedSignP": sign_p,
    "signCounts": {"leftWins": positive, "rightWins": negative, "ties": ties},
    "postActionObservationCounts": {"left": left_post_count, "right": right_post_count},
    "perSeed": paired,
}
(BUNDLE / "paired-inference.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
md = f"""# Paired-Seed Inference\n\n- Comparison: `{LABEL}`\n- Paired seeds: {n}\n- Mean MAE improvement (right minus left): {mean:.4f} pp\n- Paired SD: {sd:.4f} pp\n- Paired-t 95% CI: [{ci[0]:.4f}, {ci[1]:.4f}] pp\n- Exact two-sided sign test: p = {sign_p:.6f} ({positive} left wins, {negative} right wins, {ties} ties)\n- Post-action observations: {left_post_count} left, {right_post_count} right\n\nThe interval uses run-level MAE differences and a Student-t critical value with {n-1} degrees of freedom. The sign test is exact conditional on non-tied pairs. The post-action denominators are tick observations pooled across runs; post-action MAE remains the mean of per-run summaries.\n\n| Seed | Left MAE | Right MAE | Improvement | Left post-action n | Right post-action n |\n|---:|---:|---:|---:|---:|---:|\n"""
for row in paired:
    md += f"| {row['seed']} | {row['leftMae']:.4f} | {row['rightMae']:.4f} | {row['maeImprovement']:.4f} | {row['leftPostActionCount']} | {row['rightPostActionCount']} |\n"
(BUNDLE / "paired-inference.md").write_text(md, encoding="utf-8")
print(f"Wrote paired inference to {BUNDLE}")
