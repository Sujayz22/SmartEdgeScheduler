# Artifact Runs

Generated experiment outputs are written to `artifacts/runs/<run-label>/`.

Comparison bundles are written to `artifacts/comparisons/<comparison-label>/`.

Each run directory contains:

- `metrics.csv` - raw controller output for the run
- `cpu_vs_pred.png` - CPU versus prediction figure
- `battery.png` - battery trace figure
- `manifest.json` - run metadata for the paper appendix

Each comparison directory contains:

- `comparison.json` - structured delta summary
- `comparison.csv` - flat table for spreadsheet or paper drafting
- `comparison.md` - quick human-readable comparison note

## Recommended Paper Checklist

- Use a fixed `RANDOM_SEED`.
- Use a fixed `MAX_TICKS`.
- Record the host OS, Node.js version, and whether `@tensorflow/tfjs-node` was available.
- Keep the exact `manifest.json` with any reported figure.
- State whether the run used simulated CPU input or Prometheus-backed CPU input.
- If you report scheduler gains, compare against at least one baseline or ablation under the same seed and tick budget.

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

- `main`: adaptive predictor plus online DQN updates
- `baseline`: moving-average prediction plus heuristic fallback policy with learning disabled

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

- `predictor-only`: adaptive predictor, heuristic fallback policy
- `baseline`: moving-average prediction, heuristic fallback policy

Interpretation tip:

- If `predictor-only` beats `baseline`, the learned predictor is helping.
- If `predictor-only` is similar to `baseline` but `main` is worse, the DQN path is the likely source of the regression.
- If `predictor-only` is also worse than `baseline`, the learned predictor needs tuning before the full stack will look convincing.
