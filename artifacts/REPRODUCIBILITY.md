# Reproducibility and Simulator-Sensitivity Artifacts

This repository contains the controller prototype, exact exogenous inputs for the sensitivity experiment, per-run output, and scripts to regenerate the analyses. The reported study is a simulator experiment; it is not a Kubernetes cluster benchmark.

## Requirements

- Node.js 24.x (the authoring run used v24.14.1, Windows x64)
- npm and the committed `package-lock.json`
- Python 3 for optional paired-analysis and figure regeneration

Install dependencies from the repository root with `npm ci`. The native TensorFlow.js Node backend was unavailable in the authoring environment; the experiments used the JavaScript backend. The optional dependency may be skipped if native installation fails.

## Replay the saved exogenous signals

The versioned CSV traces in `artifacts/traces/` contain 200 ticks each for 20 seed labels and two workload profiles (`normal`, `migration_stress`). They record the three pre-action CPU signals. The manifest records SHA-256 hashes and generation metadata. Policies replay the same exogenous sequence; policy actions then modify each run's realized observations. The input traces do not force post-action outcomes to match.

Run the complete assumption-sensitivity matrix:

```powershell
npm run artifact:sensitivity
```

This replays ten shared seeds per workload profile and assumption set. Results are written to `artifacts/sensitivity/assumption-sensitivity.{json,md}` and per-run outputs to `artifacts/comparisons/`. The four settings vary action-effect/duration strength, modeled battery/action costs (including the migration temperature surcharge), or CPU-driven battery drain. They are deliberate stress assumptions, not empirically calibrated parameter intervals. Continuous temperature gain remains at the base setting in this matrix.

When the per-run comparisons already exist, regenerate only the aggregate JSON/Markdown with `npm run artifact:sensitivity:report`; the full matrix command reruns the simulations first.

To regenerate the trace inputs, run:

```powershell
npm run artifact:traces
```

This overwrites the files in `artifacts/traces/`. Compare generated SHA-256 values with the committed manifest to check determinism under the recorded runtime. To run a particular policy comparison against saved inputs, set `EXOGENOUS_TRACE_DIR=artifacts/traces`, `REACTIVE_SIMULATOR=true`, `USE_PROMETHEUS=false`, `SIMULATOR_WORKLOAD_PROFILE=normal` (or `migration_stress`), `COMPARISON_LABEL=replay-check`, `SEEDS=50001,50003`, `MAX_TICKS=200`, and `TICK_INTERVAL_MS=0`, then run `npm run artifact:compare:multiseed`. In PowerShell, set each value with `$env:NAME="value"`. The script selects each input file by seed and profile. The full preconfigured sensitivity matrix is the recommended single command because it also writes the paired report.

## Reproduction records and caveats

Each run manifest records hashes for key simulator/controller sources and the package lock, plus trace path/hash, seed, workload profile, simulator scales, runtime, and run settings. `npm run artifact:source-manifest` writes a wider SHA-256 inventory for the experiment scripts, model/policy sources, paper, and protocols to `artifacts/source-manifest.json`. CSV/JSON outputs preserve per-run metrics. A fresh output-tree replay on the same host matched all 160 per-run metric files except wall-clock timestamp values; all non-timestamp values, condition aggregates, traces, and normalized manifests matched. The detailed result is in `reproduction/INDEPENDENT_REPRODUCTION.md` and `reproduction/clean-rerun-2026-12-07-fresh/comparison-result.json`. Reproduction on a second machine by another researcher has not yet been performed. Raw CODEF source data are excluded; the separate worker trace is descriptive and does not contribute to this controller experiment.

The simulator's modeled action effects are assumptions. Sensitivity rows answer whether the observed policy contrast persists under selected changes to those assumptions; they do not establish simulator fidelity, parameter calibration, edge-device performance, or production Kubernetes benefit. Consult `LITERATURE_REVIEW.md` for the search and evidence-map protocol.
