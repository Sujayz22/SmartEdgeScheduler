# Clean-Workspace Reproduction Record

## Protocol

Date: 2026-12-07. The sensitivity experiment was replayed in `clean-rerun-2026-12-07-fresh/`, a new output tree populated from the canonical JavaScript sources, package files, scripts, and 40 saved exogenous traces. It ran ten seed pairs for two workload profiles and four assumption settings (80 paired comparisons; 160 policy runs; 200 ticks per run) with `npm run artifact:sensitivity`.

Environment: Windows x64, Node.js v24.14.1, npm 11.11.0, Python 3.14.3, TensorFlow.js 4.22.0 using its JavaScript backend; `@tensorflow/tfjs-node` was unavailable. To avoid downloading packages in the network-restricted environment, the clean source tree resolved packages from the canonical workspace's existing `node_modules` through `NODE_PATH`. This is a clean output-tree replay on the same host, not a clean dependency install or second-machine reproduction.

An earlier partial attempt was interrupted. A later attempt mistakenly reused that populated output tree; its append-only metrics logs doubled the row counts and were excluded from the comparison. The successful run used a newly created tree with empty result directories.

## Results

The comparison utility is `scripts/compare-reproduction.py`; its result is saved as `clean-rerun-2026-12-07-fresh/comparison-result.json`.

- All 40 trace CSV files and their manifest matched exactly.
- All 27 compared JavaScript source, package, and lock files matched exactly.
- All 160 metrics CSVs had matching headers and 201 rows (header plus 200 ticks). The 32,000 timestamp cells differed as expected because the runs occurred at different wall-clock times; every non-timestamp value matched.
- All eight condition aggregate JSON files, the final sensitivity report, and normalized run manifests matched exactly.
- Comparison result: **PASS** under the rule that ignores only wall-clock timestamp cells.

## Scope and Limits

This establishes repeatability from a separate, clean output tree on the same host with the same installed dependency tree. It does not establish independent execution by another researcher, another OS or machine, a clean dependency installation, simulator fidelity, or external-cluster validity. A second researcher should run the locked protocol on a separate machine from a clean dependency install and retain the command log, environment versions, report, and comparison result before submission.

The replay pass above predates later cluster-path changes on 2026-12-07. Those changes add a modeled battery fallback for non-reactive cluster mode and require namespace/selector-scoped Pod queries. The reactive research simulator's battery transition remains unchanged. The source manifest was regenerated after the changes; the final code snapshot still needs the planned independent-machine reproduction.
