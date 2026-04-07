# Smart Edge Scheduler

Smart Edge Scheduler is a Node.js research artifact for edge-aware Kubernetes scheduling. It combines:

- a Kubernetes control loop
- local edge telemetry
- a lightweight adaptive load predictor
- a DQN-style decision engine with online updates
- CSV logging and figure generation for experiment outputs

The policy path still uses TensorFlow.js for the DQN, while the predictor path is now a lightweight harmonic forecaster that is easier to reproduce and tune on the seeded simulator.

## Artifact Scope

This repository is designed to run on a laptop even without Prometheus, kubeconfig, or a live edge metrics file.

- CPU data defaults to a deterministic seeded simulator.
- Node metrics default to `/tmp/edge-metrics/node-status.txt` and fall back to `battery=100`, `temp=30`.
- Pod resize is simulated in logs.
- Pod eviction and node cordon call the Kubernetes client when kubeconfig is available; otherwise they become safe no-ops with console output.
- Plain `http://` Kubernetes API servers are disabled by default for safety; set `ALLOW_INSECURE_HTTP_KUBE_API=true` only if you intentionally want to talk to an insecure local cluster.

## Reproducibility

The artifact includes several controls intended for repeatable runs:

- Dependency versions are pinned in `package.json` and `package-lock.json`.
- The simulator and epsilon-greedy policy use a seeded RNG via `RANDOM_SEED`.
- The controller supports bounded runs via `MAX_TICKS`.
- The controller executes ticks sequentially, avoiding overlapping async intervals.

## Project Layout

- `controller.js` - main scheduler loop and experiment orchestration
- `metrics.js` - seeded simulator, telemetry reader, and Prometheus-ready CPU provider
- `lstm.js` - adaptive forecaster module kept behind the original predictor contract for compatibility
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

The main run uses the adaptive predictor plus online DQN updates. The baseline run disables learning and uses a moving-average predictor plus the heuristic fallback policy.

## Run Multi-Seed Main vs Baseline

PowerShell:

```powershell
$env:SEEDS="7,21,42,84,1337"
$env:MAX_TICKS=120
$env:TICK_INTERVAL_MS=10
$env:COMPARISON_LABEL="paper-multiseed-main-vs-baseline"
node scripts/run-multi-seed-comparison.js
```

POSIX shell:

```bash
SEEDS=7,21,42,84,1337 MAX_TICKS=120 TICK_INTERVAL_MS=10 COMPARISON_LABEL=paper-multiseed-main-vs-baseline node scripts/run-multi-seed-comparison.js
```

This writes one per-seed comparison directory plus an aggregate summary in `artifacts/comparisons/<comparison-label>/aggregate.md`.

## Run Reactive Simulator Multi-Seed

POSIX shell:

```bash
REACTIVE_SIMULATOR=true SEEDS=7,21,42,84,1337 MAX_TICKS=500 TICK_INTERVAL_MS=10 COMPARISON_LABEL=reactive-multiseed node scripts/run-multi-seed-comparison.js
```

When `REACTIVE_SIMULATOR=true`, scheduling actions affect future metrics:

- **RESIZE** reduces CPU load by ~15% for ~4 ticks and costs 2% battery
- **MIGRATE** reduces CPU load by ~25% for ~6 ticks (with a 1-tick spike) and costs 5% battery + 5°C temp bump
- Battery drains proportional to CPU load and recharges slowly when idle
- Temperature rises with sustained high CPU and cools toward ambient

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

- `predictor-only`: adaptive predictor with the heuristic fallback policy
- `baseline`: moving-average prediction with the same heuristic fallback policy

This is the cleanest way to tell whether the predictor helps before involving DQN behavior.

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
- `DISABLE_DQN_TRAINING`
- `FORCE_MOVING_AVERAGE_PREDICTOR`
- `DISABLE_LSTM_TRAINING`
- `SEEDS`
- `REACTIVE_SIMULATOR`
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

## Appendix Checklist

The paper-facing run checklist lives in [artifacts/README.md](/D:/SmartEdgeScheduler/artifacts/README.md).
