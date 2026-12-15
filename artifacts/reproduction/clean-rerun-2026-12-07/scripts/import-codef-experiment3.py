"""Import aligned CODEF Experiment 3 joinbyfield CPU/RAM series.

This emits worker-level utilization traces only. CODEF's exports do not identify
the worker name or CPU core capacity, so those fields are deliberately not
invented and this output is not directly usable by the multi-node simulator.
"""
import argparse
import csv
import hashlib
import json
import re
from datetime import datetime
from pathlib import Path


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        rows = list(reader)
    return rows


def gib(value):
    match = re.fullmatch(r"\s*([0-9.]+)\s*(GiB|MiB|B)\s*", value, re.I)
    if not match:
        raise ValueError(f"Unrecognized memory unit: {value!r}")
    number, unit = float(match.group(1)), match.group(2).lower()
    return number if unit == "gib" else number / 1024 if unit == "mib" else number / (1024 ** 3)


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=Path("codef/HEU-101092696-CODECO-CODEF/Experiment_3"))
    parser.add_argument("--output", type=Path, default=Path("data/normalized/codef-experiment3-worker.csv"))
    parser.add_argument("--manifest", type=Path, default=Path("data/normalized/codef-experiment3-manifest.json"))
    args = parser.parse_args()
    dataset = args.dataset.resolve()
    cpu_files = sorted((dataset / "CPU").glob("*joinbyfield*.csv"))
    ram_files = sorted((dataset / "RAM").glob("*joinbyfield*.csv"))
    if not cpu_files or not ram_files:
        raise SystemExit(f"No joinbyfield CSVs found under {dataset}")

    cpu_data = []
    ram_data = []
    for path in cpu_files:
        rows = read_csv(path)
        cpu_data.append((path, {row["Time"]: row for row in rows}))
    for path in ram_files:
        rows = read_csv(path)
        ram_data.append((path, {row["Time"]: row for row in rows}))

    pairs = []
    used_ram = set()
    unmatched_cpu = []
    for cpu_path, cpu_rows in cpu_data:
        best = None
        for ram_path, ram_rows in ram_data:
            common = set(cpu_rows).intersection(ram_rows)
            score = len(common) / max(1, min(len(cpu_rows), len(ram_rows)))
            if best is None or (score, len(common)) > (best[0], best[1]):
                best = (score, len(common), ram_path, ram_rows, common)
        if not best or best[0] < 0.99:
            unmatched_cpu.append(cpu_path.name)
            continue
        _, common_count, ram_path, ram_rows, common = best
        if ram_path in used_ram:
            raise SystemExit(f"Ambiguous pairing: {ram_path.name} would be reused; inspect source timestamps.")
        used_ram.add(ram_path)
        pairs.append((cpu_path, cpu_rows, ram_path, ram_rows, sorted(common)))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    fields = ["trace_id", "timestamp", "node", "cpu_pct", "memory_pct", "memory_used_gib", "memory_capacity_gib", "cpu_capacity_cores", "cpu_source", "memory_source"]
    total_rows = 0
    written_timestamps = {}
    pair_meta = []
    with args.output.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        for cpu_path, cpu_rows, ram_path, ram_rows, times in pairs:
            trace_id = "codef-exp3-contiguous-worker-series"
            for timestamp in times:
                c, m = cpu_rows[timestamp], ram_rows[timestamp]
                cpu_idle = float(c["Idle"].strip().removesuffix("%"))
                used = gib(m["Used"])
                capacity = gib(m["Total"])
                if not 0 <= cpu_idle <= 100 or capacity <= 0 or used < 0 or used > capacity * 1.02:
                    raise SystemExit(f"Invalid utilization or memory capacity at {timestamp} ({cpu_path.name}, {ram_path.name})")
                output_values = {
                    "trace_id": trace_id, "timestamp": timestamp,
                    "node": "worker_identity_unavailable",
                    "cpu_pct": round(100 - cpu_idle, 4),
                    "memory_pct": round(100 * used / capacity, 4),
                    "memory_used_gib": round(used, 6),
                    "memory_capacity_gib": round(capacity, 6),
                    "cpu_capacity_cores": "",
                    "cpu_source": cpu_path.name, "memory_source": ram_path.name,
                }
                prior = written_timestamps.get(timestamp)
                if prior:
                    if prior["cpu_pct"] != output_values["cpu_pct"] or prior["memory_pct"] != output_values["memory_pct"]:
                        raise SystemExit(f"Conflicting repeated boundary sample at {timestamp}.")
                    continue
                writer.writerow(output_values)
                written_timestamps[timestamp] = output_values
                total_rows += 1
            interval_seconds = None
            if len(times) > 1:
                interval_seconds = int((datetime.fromisoformat(times[1]) - datetime.fromisoformat(times[0])).total_seconds())
            pair_meta.append({
                "trace_id": trace_id, "start": times[0], "end": times[-1], "aligned_rows": len(times),
                "sampling_interval_seconds": interval_seconds,
                "cpu_file": cpu_path.name, "cpu_sha256": digest(cpu_path),
                "memory_file": ram_path.name, "memory_sha256": digest(ram_path),
                "node_identity": "not present in source export",
                "cpu_capacity_cores": "not present in source export",
            })

    manifest = {
        "dataset": "CODEF Experiment 3 joinbyfield exports",
        "source_directory": str(dataset),
        "interpretation": "Worker-level utilization traces from controlled Kubernetes experiments; not verified multi-node placement traces.",
        "cpu_definition": "100 - Idle (%)",
        "memory_definition": "Used / Total (%)",
        "rows_written": total_rows,
        "pairs_written": len(pair_meta),
        "unique_timestamps_written": total_rows,
        "unmatched_cpu_files": unmatched_cpu,
        "unmatched_ram_files": [p.name for p in ram_files if p not in used_ram],
        "limitations": [
            "The exports do not include worker/node identity.",
            "The exports do not include CPU core capacity.",
            "These data cannot support a claim of multi-node scheduling or migration improvement without additional topology and capacity metadata.",
        ],
        "pairs": pair_meta,
    }
    args.manifest.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({"output": str(args.output), "manifest": str(args.manifest), "pairs": len(pair_meta), "rows": total_rows, "unmatched_cpu": unmatched_cpu, "unmatched_ram": manifest["unmatched_ram_files"]}, indent=2))


if __name__ == "__main__":
    main()
