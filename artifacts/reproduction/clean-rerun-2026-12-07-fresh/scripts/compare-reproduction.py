"""Compare a clean replay workspace with the canonical sensitivity artifacts."""
import argparse
import hashlib
import json
from pathlib import Path


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def compare_tree(left: Path, right: Path, pattern: str):
    left_files = {p.relative_to(left).as_posix(): p for p in left.rglob(pattern)}
    right_files = {p.relative_to(right).as_posix(): p for p in right.rglob(pattern)}
    missing = sorted(set(left_files) ^ set(right_files))
    different = sorted(
        name for name in set(left_files) & set(right_files)
        if digest(left_files[name]) != digest(right_files[name])
    )
    return {"left_count": len(left_files), "right_count": len(right_files), "missing_or_extra": missing, "different_sha256": different}


def normalize_manifest(value):
    return {k: v for k, v in value.items() if k not in {"startedAt", "completedAt", "plotStatus"}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", type=Path, required=True, help="Canonical project root")
    parser.add_argument("--reproduction", type=Path, required=True, help="Clean replay workspace root")
    parser.add_argument("--output", type=Path, required=True, help="Comparison JSON output path")
    args = parser.parse_args()
    reference = args.reference.resolve()
    reproduction = args.reproduction.resolve()

    traces = compare_tree(reference / "artifacts" / "traces", reproduction / "artifacts" / "traces", "*.csv")
    metrics = compare_tree(reference / "artifacts" / "runs", reproduction / "artifacts" / "runs", "sensitivity-*/metrics.csv")
    source_paths = [
        *(p.relative_to(reference).as_posix() for p in reference.glob("*.js")),
        *(p.relative_to(reference).as_posix() for p in (reference / "scripts").glob("*.js")),
        "package.json", "package-lock.json", "plot.py",
    ]
    source_differences = [
        name for name in sorted(source_paths)
        if not (reproduction / name).is_file() or digest(reference / name) != digest(reproduction / name)
    ]
    trace_manifest_equal = digest(reference / "artifacts" / "traces" / "manifest.json") == digest(reproduction / "artifacts" / "traces" / "manifest.json")
    report_a = read_json(reference / "artifacts" / "sensitivity" / "assumption-sensitivity.json")
    report_b = read_json(reproduction / "artifacts" / "sensitivity" / "assumption-sensitivity.json")
    report_equal = report_a == report_b

    labels_a = sorted(p.name for p in (reference / "artifacts" / "comparisons").glob("sensitivity-*") if (p / "aggregate.json").exists())
    labels_b = sorted(p.name for p in (reproduction / "artifacts" / "comparisons").glob("sensitivity-*") if (p / "aggregate.json").exists())
    aggregate_differences = []
    if labels_a != labels_b:
        aggregate_differences.append("comparison label sets differ")
    for label in sorted(set(labels_a) & set(labels_b)):
        if read_json(reference / "artifacts" / "comparisons" / label / "aggregate.json") != read_json(reproduction / "artifacts" / "comparisons" / label / "aggregate.json"):
            aggregate_differences.append(label)

    manifests_a = {p.relative_to(reference / "artifacts" / "runs").as_posix(): p for p in (reference / "artifacts" / "runs").rglob("sensitivity-*/manifest.json")}
    manifests_b = {p.relative_to(reproduction / "artifacts" / "runs").as_posix(): p for p in (reproduction / "artifacts" / "runs").rglob("sensitivity-*/manifest.json")}
    manifest_differences = sorted(set(manifests_a) ^ set(manifests_b))
    for name in sorted(set(manifests_a) & set(manifests_b)):
        if normalize_manifest(read_json(manifests_a[name])) != normalize_manifest(read_json(manifests_b[name])):
            manifest_differences.append(name)

    result = {
        "referenceRoot": str(reference),
        "reproductionRoot": str(reproduction),
        "traceCsvSha256": traces,
        "traceManifestExactMatch": trace_manifest_equal,
        "sourceFilesCompared": len(source_paths),
        "sourceFileDifferences": source_differences,
        "runMetricsCsvSha256": metrics,
        "sensitivityReportExactMatch": report_equal,
        "aggregateLabels": {"reference": labels_a, "reproduction": labels_b},
        "aggregateJsonDifferences": aggregate_differences,
        "normalizedRunManifestDifferences": manifest_differences,
        "pass": not (traces["missing_or_extra"] or traces["different_sha256"] or not trace_manifest_equal or source_differences or metrics["missing_or_extra"] or metrics["different_sha256"] or not report_equal or aggregate_differences or manifest_differences),
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    raise SystemExit(0 if result["pass"] else 1)


if __name__ == "__main__":
    main()
