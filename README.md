# Smart Edge Scheduler

Smart Edge Scheduler is a Node.js research artifact for edge-aware Kubernetes scheduling. It combines:

- a Kubernetes control loop
- local edge telemetry
- an online-trained LSTM load predictor
- a DQN-style decision engine with online updates
- CSV logging and figure generation for experiment outputs

The project prefers `@tensorflow/tfjs-node` for faster local training when it is available, but it automatically falls back to plain `@tensorflow/tfjs` when native bindings are unavailable.

## Artifact Scope

This repository is designed to run on a laptop even without Prometheus, kubeconfig, or a live edge metrics file.

- CPU data defaults to a deterministic seeded simulator.
- Node metrics default to `/tmp/edge-metrics/node-status.txt` and fall back to `battery=100`, `temp=30`.
- Pod resize is simulated in logs.
- Pod eviction and node cordon call the Kubernetes client when kubeconfig is available; otherwise they become safe no-ops with console output.

## Reproducibility

The artifact includes several controls intended for repeatable runs:

- Dependency versions are pinned in `package.json` and `package-lock.json`.
- The simulator and epsilon-greedy policy use a seeded RNG via `RANDOM_SEED`.
- The controller supports bounded runs via `MAX_TICKS`.
- The controller executes ticks sequentially, avoiding overlapping async intervals.

## Project Layout

- `controller.js` - main scheduler loop and experiment orchestration
- `metrics.js` - seeded simulator, telemetry reader, and Prometheus-ready CPU provider
- `lstm.js` - prediction model factory, online training step, and inference helper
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
node controller.js
```

POSIX shell:

```bash
RANDOM_SEED=42 MAX_TICKS=120 node controller.js
```

Each tick appends one row to `metrics.csv`. The run stops automatically after `MAX_TICKS` ticks. If `MAX_TICKS` is omitted or set to `0`, the controller runs continuously.

## Plot Experiment Figures

Install Python packages first if needed:

```bash
pip install pandas matplotlib
```

Then generate the figures:

```bash
py -3 plot.py
```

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
- `MIN_LSTM_TRAINING_STEPS`
- `LSTM_TRAINING_EPOCHS`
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
