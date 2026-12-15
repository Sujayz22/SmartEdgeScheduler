import json
import math
import os
from pathlib import Path


LABEL = os.environ.get("TRACE_EXPERIMENT_LABEL", "multinode-counterfactual")
ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "artifacts" / "trace-experiments" / LABEL / "simulation-results.json"
OUTPUT = RESULTS.parent / "paired-inference.json"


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
    intervals = 4000
    step = end / intervals
    total = student_pdf(0, degrees) + student_pdf(end, degrees)
    total += 4 * sum(student_pdf(i * step, degrees) for i in range(1, intervals, 2))
    total += 2 * sum(student_pdf(i * step, degrees) for i in range(2, intervals, 2))
    return 0.5 + sign * total * step / 3


def student_quantile(probability, degrees):
    low, high = 0.0, 100.0
    for _ in range(60):
        middle = (low + high) / 2
        if student_cdf(middle, degrees) < probability:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def exact_sign_p(values):
    positive = sum(value > 0 for value in values)
    negative = sum(value < 0 for value in values)
    ties = len(values) - positive - negative
    non_ties = positive + negative
    if not non_ties:
        return 1.0, positive, negative, ties
    tail = sum(math.comb(non_ties, k) for k in range(min(positive, negative) + 1))
    return min(1.0, 2 * tail / (2**non_ties)), positive, negative, ties


def paired_metric(rows, metric):
    differences = []
    for row in rows:
        no_action = row["no_action"][metric]
        least_loaded = row["least_loaded"][metric]
        differences.append(no_action - least_loaded)
    n = len(differences)
    average = sum(differences) / n
    sd = math.sqrt(sum((value - average) ** 2 for value in differences) / (n - 1)) if n > 1 else 0
    if n > 1:
        critical = student_quantile(0.975, n - 1)
        ci = [average - critical * sd / math.sqrt(n), average + critical * sd / math.sqrt(n)]
    else:
        critical, ci = None, None
    sign_p, positive, negative, ties = exact_sign_p(differences)
    return {
        "metric": metric,
        "differenceDefinition": "no_action minus least_loaded; positive favors least_loaded",
        "pairedTraceCount": n,
        "meanDifference": average,
        "sdDifference": sd,
        "pairedT95CI": ci,
        "exactTwoSidedSignP": sign_p,
        "signCounts": {"leastLoadedWins": positive, "noActionWins": negative, "ties": ties},
        "perTrace": [{"traceId": row["traceId"], "difference": value} for row, value in zip(rows, differences)],
    }


def main():
    source = json.loads(RESULTS.read_text(encoding="utf-8"))
    paired = {}
    for row in source["results"]:
        paired.setdefault(row["traceId"], {})[row["policy"]] = row
    rows = []
    for trace_id, policies in paired.items():
        if set(policies) != {"no_action", "least_loaded"}:
            raise ValueError(f"Trace {trace_id} is missing one paired policy result.")
        rows.append({"traceId": trace_id, **policies})
    rows.sort(key=lambda row: row["traceId"])
    metrics = [
        paired_metric(rows, "anyHotFrameRate"),
        paired_metric(rows, "cpuHotNodeTickRate"),
        paired_metric(rows, "memoryHotNodeTickRate"),
    ]
    output = {
        "comparisonLabel": LABEL,
        "pairedTraceCount": len(rows),
        "unit": "trace_id; verify that each ID represents an independent experiment run",
        "primaryOutcome": metrics[0],
        "secondaryOutcomes": metrics[1:],
        "warning": "Paired t intervals and sign tests do not correct for trace dependence, post-hoc outcome selection, or simulator action-effect assumptions.",
    }
    OUTPUT.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    primary = metrics[0]
    ci = primary["pairedT95CI"]
    ci_text = "not estimable (n<2)" if ci is None else f"[{ci[0]:.4f}, {ci[1]:.4f}]"
    sign = primary["signCounts"]
    markdown = f"""# Paired Trace-Level Inference

- Label: `{LABEL}`
- Paired trace groups: {len(rows)}
- Primary outcome: {primary['metric']}
- Mean paired improvement: {primary['meanDifference']:.6f} (95% paired-t CI {ci_text})
- Exact two-sided sign test: p = {primary['exactTwoSidedSignP']:.6g} ({sign['leastLoadedWins']} least-loaded wins, {sign['noActionWins']} no-action wins, {sign['ties']} ties)

Positive differences favor least-loaded. Trace IDs, not timestamps, are the analysis units. Check provenance before treating trace IDs as independent. Outcomes are conditional on the specified counterfactual migration model.

| Trace ID | No-action hot-frame rate | Least-loaded hot-frame rate | Improvement |
| --- | ---: | ---: | ---: |
"""
    for row in rows:
        left = row["no_action"]["anyHotFrameRate"]
        right = row["least_loaded"]["anyHotFrameRate"]
        markdown += f"| {row['traceId']} | {left:.6f} | {right:.6f} | {left - right:.6f} |\n"
    (OUTPUT.parent / "paired-inference.md").write_text(markdown, encoding="utf-8")
    print(f"Wrote paired trace-level inference to {OUTPUT.parent}")


if __name__ == "__main__":
    main()
