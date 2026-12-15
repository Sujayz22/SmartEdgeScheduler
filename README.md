# Smart Edge Scheduler

Smart Edge Scheduler is a Node.js research artifact for edge-aware Kubernetes scheduling. It combines:

- a Kubernetes control loop
- local edge telemetry
- an online-trained LSTM load predictor
- a DQN-style decision engine with online updates
- CSV logging and figure generation for experiment outputs

Both the predictor and the policy use TensorFlow.js. The main paper-facing protocol is simulator-based and seed-controlled; it records the seed and runtime details needed for independent reruns.

## Artifact Scope

This repository is designed to run on a laptop even without Prometheus, kubeconfig, or a live edge metrics file.

- CPU data defaults to a deterministic seeded simulator.
- Node metrics are read from `NODE_METRICS_PATH` when that file exists. When no sensor file is available, battery and temperature are modeled from CPU observations instead of remaining at fixed fallback values. In non-reactive cluster mode, battery includes an idle drain (default `0.05` percentage points per tick) and does not recharge spontaneously. These are estimates, not physical battery measurements.
- Pod resize is simulated in logs.
- Pod eviction and node cordon are disabled unless `ENABLE_CLUSTER_ACTIONS=true`. The controller requires `CLUSTER_VALIDATION_NAMESPACE` and `CLUSTER_VALIDATION_SELECTOR` and only targets matching Pods in that namespace.
- Plain `http://` Kubernetes API servers are disabled by default for safety; set `ALLOW_INSECURE_HTTP_KUBE_API=true` only if you intentionally want to talk to an insecure local cluster.

## Reproducibility

The artifact includes several controls intended for repeatable runs:

- Dependency versions are pinned in `package.json` and `package-lock.json`.
- The simulator and epsilon-greedy policy use a seeded RNG via `RANDOM_SEED`.
- LSTM/DQN model initialization and replay-buffer sampling are also seed-controlled via `RANDOM_SEED`.
- The controller supports bounded runs via `MAX_TICKS`.
- The controller executes ticks sequentially, avoiding overlapping async intervals.

## Project Layout

- `controller.js` - main scheduler loop and experiment orchestration
- `metrics.js` - seeded simulator, telemetry reader, and Prometheus-ready CPU provider
- `lstm.js` - online-trained LSTM predictor and moving-average fallback baseline
- `dqn.js` - DQN model, fallback policy, reward function, and online training step
- `actions.js` - Kubernetes actions for resize, eviction, and cordon
- `logger.js` - CSV logging
- `plot.py` - figure generation from `metrics.csv`
- `rng.js` - deterministic pseudo-random generator for repeatable experiments

## Install

```bash
npm install
```

## Run A Bounded Artifact Experiment

PowerShell:

```powershell
$env:RANDOM_SEED=42
$env:MAX_TICKS=120
$env:RUN_LABEL="paper-main"
node scripts/run-artifact.js
```

POSIX shell:

```bash
RANDOM_SEED=42 MAX_TICKS=120 RUN_LABEL=paper-main node scripts/run-artifact.js
```

Each run writes its outputs to `artifacts/runs/<run-label>/`, including `metrics.csv`, both PNG figures, and a `manifest.json` file with run metadata. The run stops automatically after `MAX_TICKS` ticks. If `MAX_TICKS` is omitted or set to `0`, the controller runs continuously.

If `npm` works in your shell, the equivalent command is:

```bash
npm run artifact:run
```

## Run Main vs Baseline Comparison

PowerShell:

```powershell
$env:RANDOM_SEED=42
$env:MAX_TICKS=120
$env:COMPARISON_LABEL="paper-main-vs-baseline"
node scripts/run-comparison.js
```

POSIX shell:

```bash
RANDOM_SEED=42 MAX_TICKS=120 COMPARISON_LABEL=paper-main-vs-baseline node scripts/run-comparison.js
```

This creates:

- `artifacts/runs/<comparison-label>-main/`
- `artifacts/runs/<comparison-label>-baseline/`
- `artifacts/comparisons/<comparison-label>/comparison.json`
- `artifacts/comparisons/<comparison-label>/comparison.csv`
- `artifacts/comparisons/<comparison-label>/comparison.md`

The main run uses the online-trained LSTM predictor plus online DQN updates. The baseline run disables learning and uses a moving-average predictor plus the heuristic fallback policy.

Supported comparison profiles:

- `main` - online-trained predictor plus DQN-style policy updates
- `baseline` - moving-average predictor plus the original heuristic fallback policy
- `predictor_only` - online-trained predictor with DQN disabled
- `no_action` - moving-average predictor with all scheduling actions disabled
- `hpa_like` - moving-average predictor with CPU-threshold resize-only behavior
- `conservative_heuristic` - moving-average predictor with stricter battery-aware intervention rules
- `oracle_predictor` - simulator upper bound using observed tick CPU as the prediction with conservative policy rules
- `kubernetes_default` - alias for no custom scheduling action

Example baseline comparison:

```powershell
$env:RANDOM_SEED=42
$env:MAX_TICKS=120
$env:COMPARISON_LABEL="paper-hpa-like-vs-no-action"
$env:LEFT_VARIANT="hpa_like"
$env:RIGHT_VARIANT="no_action"
node scripts/run-comparison.js
```

## Run Multi-Seed Main vs Baseline

PowerShell:

```powershell
$env:SEEDS="7,21,42,84,1337"
$env:MAX_TICKS=120
$env:TICK_INTERVAL_MS=10
$env:COMPARISON_LABEL="paper-multiseed-main-vs-baseline"
node scripts/run-multi-seed-report.js
```

POSIX shell:

```bash
SEEDS=7,21,42,84,1337 MAX_TICKS=120 TICK_INTERVAL_MS=10 COMPARISON_LABEL=paper-multiseed-main-vs-baseline node scripts/run-multi-seed-report.js
```

This writes one per-seed comparison directory plus an aggregate summary in `artifacts/comparisons/<comparison-label>/aggregate.md`. The aggregate report includes mean, standard deviation, and per-seed win counts.

The report also splits prediction error into normal periods and the configurable `POST_ACTION_WINDOW` ticks following a resize or migration. This prevents controller-induced state changes from being hidden inside one pooled forecasting score.

## Run Baseline Matrix

PowerShell:

```powershell
$env:MATRIX_LABEL="paper-baseline-matrix"
$env:SEEDS="7,21,42,84,1337"
$env:MAX_TICKS=200
$env:TICK_INTERVAL_MS=10
$env:LEFT_VARIANT="main"
$env:BASELINE_VARIANTS="baseline,no_action,hpa_like,conservative_heuristic,oracle_predictor"
node scripts/run-baseline-matrix.js
```

POSIX shell:

```bash
MATRIX_LABEL=paper-baseline-matrix SEEDS=7,21,42,84,1337 MAX_TICKS=200 TICK_INTERVAL_MS=10 LEFT_VARIANT=main BASELINE_VARIANTS=baseline,no_action,hpa_like,conservative_heuristic,oracle_predictor node scripts/run-baseline-matrix.js
```

This creates one multi-seed aggregate per baseline and an index at `artifacts/comparisons/<matrix-label>/baseline-matrix.md`.

## Run Reactive Simulator Multi-Seed

POSIX shell:

```bash
REACTIVE_SIMULATOR=true SEEDS=7,21,42,84,1337 MAX_TICKS=500 TICK_INTERVAL_MS=10 COMPARISON_LABEL=reactive-multiseed node scripts/run-multi-seed-report.js
```

When `REACTIVE_SIMULATOR=true`, scheduling actions affect future metrics:

- **RESIZE** reduces CPU load by ~15% for ~4 ticks and costs 2% battery
- **MIGRATE** reduces CPU load by ~25% for ~6 ticks (with a 1-tick spike) and costs 5% battery + 5°C temp bump
- Battery drains proportional to CPU load and recharges slowly when idle
- Temperature rises with sustained high CPU and cools toward ambient

The reactive simulator retains its original research battery model, including slow recharge at low CPU. In cluster mode (`REACTIVE_SIMULATOR=false`), missing node sensor files use the separate modeled node-metrics path; CPU observations can come from Prometheus when enabled. Set `SIMULATE_NODE_METRICS=true` to force the estimate or `SIMULATE_NODE_METRICS=false` to use the sensor file and its configured fallback.

### Migration-Stress Workload

The normal workload is unchanged. To test migration behavior separately, use a deterministic profile with sustained critical-load windows:

```powershell
$env:REACTIVE_SIMULATOR="true"
$env:SIMULATOR_WORKLOAD_PROFILE="migration_stress"
$env:MAX_TICKS=200
$env:RUN_LABEL="migration-stress-main"
node scripts/run-artifact.js
```

Record this as a distinct experiment family; do not combine it with the normal-workload headline result.

## Run Predictor-Only Ablation

PowerShell:

```powershell
$env:RANDOM_SEED=42
$env:MAX_TICKS=120
$env:COMPARISON_LABEL="paper-predictor-vs-baseline"
node scripts/run-predictor-ablation.js
```

POSIX shell:

```bash
RANDOM_SEED=42 MAX_TICKS=120 COMPARISON_LABEL=paper-predictor-vs-baseline node scripts/run-predictor-ablation.js
```

This compares:

- `predictor-only`: LSTM predictor with the heuristic fallback policy
- `baseline`: moving-average prediction with the same heuristic fallback policy

This is the cleanest way to tell whether the predictor helps before involving DQN behavior.

## Run The Submission Bundle

PowerShell:

```powershell
$env:PAPER_LABEL="paper-static-500t"
$env:SEEDS="7,21,42,84,1337"
$env:MAX_TICKS=500
$env:TICK_INTERVAL_MS=10
node scripts/run-paper-bundle.js
```

POSIX shell:

```bash
PAPER_LABEL=paper-static-500t SEEDS=7,21,42,84,1337 MAX_TICKS=500 TICK_INTERVAL_MS=10 node scripts/run-paper-bundle.js
```

This runs the recommended static multi-seed comparison plus the predictor ablation, then writes a paper-facing summary to `artifacts/SUBMISSION_BUNDLE.md`.

## Plot Experiment Figures

Install Python packages first if needed:

```bash
pip install pandas matplotlib
```

Then generate the figures:

```bash
py -3 plot.py
```

By default this reads `metrics.csv` from the repository root and writes figures into the repository root. The artifact runner sets `PLOT_METRICS_PATH` and `PLOT_OUTPUT_DIR` automatically so per-run figures stay inside `artifacts/runs/<run-label>/`.

This produces:

- `cpu_vs_pred.png`
- `battery.png`

## Optional Prometheus Input

Prometheus can be enabled by setting:

```bash
USE_PROMETHEUS=true
PROMETHEUS_URL=http://localhost:9090/api/v1/query
```

The default query is:

```text
sum(rate(container_cpu_usage_seconds_total[1m])) by (pod)
```

## Key Environment Variables

- `RANDOM_SEED`
- `MAX_TICKS`
- `TICK_INTERVAL_MS`
- `HISTORY_WINDOW`
- `MIN_PREDICTOR_HISTORY`
- `PREDICTOR_PERIOD_DIVISOR`
- `PREDICTOR_RIDGE_LAMBDA`
- `DEFAULT_NODE_NAME`
- `LOW_BATTERY_THRESHOLD`
- `HIGH_TEMP_THRESHOLD`
- `NODE_METRICS_PATH`
- `SIMULATE_NODE_METRICS`
- `SIM_BATTERY_IDLE_DRAIN` (modeled idle drain in percentage points per tick; default `0.05`)
- `USE_PROMETHEUS`
- `PROMETHEUS_URL`
- `PROMETHEUS_CPU_QUERY`
- `MIN_TRAINING_STEPS_FOR_POLICY`
- `DQN_EPSILON`
- `DQN_GAMMA`
- `ALLOW_INSECURE_HTTP_KUBE_API`
- `RUN_LABEL`
- `RUN_VARIANT`
- `COMPARISON_LABEL`
- `LEFT_VARIANT`
- `RIGHT_VARIANT`
- `FORCE_FALLBACK_POLICY`
- `FORCE_IGNORE_POLICY`
- `FORCE_ORACLE_PREDICTOR`
- `DISABLE_DQN_TRAINING`
- `POLICY_PROFILE`
- `FORCE_MOVING_AVERAGE_PREDICTOR`
- `DISABLE_LSTM_TRAINING`
- `SEEDS`
- `REACTIVE_SIMULATOR`
- `CLUSTER_VALIDATION_NAMESPACE`
- `CLUSTER_VALIDATION_SELECTOR`
- `ENABLE_CLUSTER_ACTIONS`
- `SIMULATOR_WORKLOAD_PROFILE` (`normal` or `migration_stress`)
- `REWARD_MATCH_STRONG_BONUS`
- `REWARD_MATCH_WEAK_BONUS`
- `REWARD_MISS_PENALTY`
- `IGNORE_LOW_LOAD_BONUS`
- `IGNORE_HIGH_LOAD_PENALTY`
- `RESIZE_ACTION_COST`
- `RESIZE_HIGH_LOAD_BONUS`
- `RESIZE_LOW_LOAD_PENALTY`
- `MIGRATE_ACTION_COST`
- `MIGRATE_CRITICAL_BONUS`
- `MIGRATE_NON_CRITICAL_PENALTY`
- `HIGH_LOAD_THRESHOLD`
- `LOW_LOAD_THRESHOLD`
- `METRICS_LOG_PATH`
- `PLOT_METRICS_PATH`
- `PLOT_OUTPUT_DIR`

## Claim Scope

The strongest supported claim is narrower: in the documented reactive simulator, the full predictor/controller package had lower forecast error than the moving-average/heuristic baseline in all 20 paired replication seeds and lower mean intervention cost. Post-hoc ten-seed controls show tradeoffs, not dominance, and stress cases show higher disruption cost for the full package. These are simulator-conditional findings, not evidence of production Kubernetes benefit or system-level safety. See [the current manuscript](artifacts/IEEE_PAPER.tex), [the review PDF](artifacts/IEEE_PAPER.pdf), and [publication readiness](artifacts/PUBLICATION_READINESS.md).

## Scoped Kubernetes Validation

For cluster-backed validation, first verify one explicitly scoped workload without mutating the cluster:

```powershell
$env:CLUSTER_VALIDATION_NAMESPACE="research"
$env:CLUSTER_VALIDATION_SELECTOR="app=edge-api"
npm run cluster:pdb-preflight
```

The preflight lists only the selected Pods and PodDisruptionBudgets, reports `disruptionsAllowed`, and performs no eviction, cordon, resize, or other write. It requires a safe kubeconfig and explicit namespace/selector. Kubernetes documents that voluntary disruptions should use the Eviction API and that PDBs constrain those evictions: https://kubernetes.io/docs/concepts/workloads/pods/disruptions/

The current local Kind check also installed pinned Metrics Server v0.9.1 and ran six-tick controller smoke tests against idle Pods and a separate 200m-capped CPU probe. Both verified Metrics API ingestion and modeled battery drain with cluster actions disabled. They do not validate policy efficacy, eviction, energy, or physical-cluster performance. The single-node Kind kubelet TLS workaround is test-only. See [the dated validation record](artifacts/CLUSTER_VALIDATION_STATUS.md), [idle CSV](artifacts/reproduction/cluster-kind-smoke-2026-12-07.csv), and [capped-load CSV](artifacts/reproduction/cluster-kind-cpu-smoke-2026-12-07.csv).

Actual cluster actions are disabled unless `ENABLE_CLUSTER_ACTIONS=true`; do not enable them until the read-only preflight is satisfactory and the target workload has been approved.

## Appendix Checklist

The paper-facing run checklist lives in [artifacts/README.md](/D:/SmartEdgeScheduler/artifacts/README.md).
