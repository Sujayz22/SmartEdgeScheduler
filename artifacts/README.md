# Artifact Runs

Generated experiment outputs are written to `artifacts/runs/<run-label>/`.

Comparison bundles are written to `artifacts/comparisons/<comparison-label>/`.

The saved-trace replay inputs, SHA-256 manifest, assumption sensitivity matrix, and rerun instructions are documented in [REPRODUCIBILITY.md](REPRODUCIBILITY.md). Literature search scope and screening limits are documented in [LITERATURE_REVIEW.md](LITERATURE_REVIEW.md); that evidence map is a rapid scoping search, not a systematic review.

Each run directory contains:

- `metrics.csv` - raw controller output for the run
- `cpu_vs_pred.png` - CPU versus prediction figure
- `battery.png` - battery trace figure
- `manifest.json` - run metadata for the paper appendix

Each comparison directory contains:

- `comparison.json` - structured delta summary
- `comparison.csv` - flat table for spreadsheet or paper drafting
- `comparison.md` - quick human-readable comparison note
- `aggregate.json` / `aggregate.md` - multi-seed summaries when the comparison was run in aggregate mode

Action-aware summaries report prediction MAE for normal periods and for the `POST_ACTION_WINDOW` ticks after an intervention. A missing action type is reported as `n/a`, not as zero error.

## Recommended Paper Checklist

- Use a fixed seed set, not a single convenient seed, for any headline result.
- Use a fixed `MAX_TICKS`.
- Record the host OS, Node.js version, and whether `@tensorflow/tfjs-node` was available.
- Keep the exact `manifest.json` with any reported figure.
- State whether the run used simulated CPU input or Prometheus-backed CPU input.
- If you report scheduler gains, compare against at least one baseline or ablation under the same seed and tick budget.
- Make the claim scope explicit: current evidence is simulator-based.

## Example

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

## Main vs Baseline Workflow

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

The comparison runner executes:

- `main`: online-trained LSTM predictor plus online DQN updates
- `baseline`: moving-average prediction plus heuristic fallback policy with learning disabled

Additional baseline profiles are available through `LEFT_VARIANT` and `RIGHT_VARIANT`:

- `no_action`: moving-average prediction with all actions disabled
- `hpa_like`: moving-average prediction with CPU-threshold resize-only control
- `conservative_heuristic`: moving-average prediction with stricter battery-aware intervention rules
- `oracle_predictor`: simulator-only upper bound that uses observed tick CPU as the prediction with conservative control
- `kubernetes_default`: no custom scheduling action

Example:

```powershell
$env:RANDOM_SEED=42
$env:MAX_TICKS=120
$env:COMPARISON_LABEL="baseline-hpa-vs-no-action"
$env:LEFT_VARIANT="hpa_like"
$env:RIGHT_VARIANT="no_action"
node scripts/run-comparison.js
```

## Predictor-Only Ablation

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

The predictor ablation executes:

- `predictor-only`: online-trained LSTM predictor, heuristic fallback policy
- `baseline`: moving-average prediction, heuristic fallback policy

Interpretation tip:

- If `predictor-only` beats `baseline`, the learned predictor is helping.
- If `predictor-only` is similar to `baseline` but `main` is worse, the DQN path is the likely source of the regression.
- If `predictor-only` is also worse than `baseline`, the learned predictor needs tuning before the full stack will look convincing.

## Submission Bundle Workflow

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

This generates:

- a refreshed static multi-seed aggregate
- a refreshed predictor ablation
- `artifacts/SUBMISSION_BUNDLE.md` with the exact files and claims to cite

## Baseline Matrix Workflow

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

This writes `baseline-matrix.md` and `baseline-matrix.json` under `artifacts/comparisons/<matrix-label>/`, plus one aggregate comparison per listed baseline.
