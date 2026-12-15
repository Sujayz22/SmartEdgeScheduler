# Reproduction Protocol for the IEEE Manuscript

The manuscript's primary experiment uses a reactive simulator, the seed set `7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, 32749`, and a 200-tick horizon. Workload innovations, policy exploration, and predictor replay sampling use separate pseudorandom streams. Each paired seed receives the same exogenous workload innovations; observed CPU traces may then diverge because the simulator applies each policy's actions.

## Main Comparison

From PowerShell at the repository root:

```powershell
$env:SEEDS='7,21,42,84,1337,2027,4099,8191,16381,32749'
$env:MAX_TICKS='200'
$env:TICK_INTERVAL_MS='0'
$env:COMPARISON_LABEL='ieee-final-reactive-10x200'
$env:LEFT_VARIANT='main'
$env:RIGHT_VARIANT='baseline'
$env:REACTIVE_SIMULATOR='true'
node scripts/run-multi-seed-report.js
python scripts/analyze-paired-results.py
```

The aggregate, per-seed comparisons, run manifests, metrics CSV files, and paired-inference report are written under `artifacts/comparisons/ieee-final-reactive-10x200/` and `artifacts/runs/`.

## Independent 20-Seed Replication

The manuscript's main result is now supported by a separate seed set:

```powershell
$env:SEEDS='50001,50003,50007,50011,50013,50017,50021,50023,50027,50031,50033,50037,50041,50047,50051,50053,50057,50059,50063,50069'
$env:MAX_TICKS='200'
$env:TICK_INTERVAL_MS='0'
$env:COMPARISON_LABEL='ieee-extension-reactive-20x200'
$env:LEFT_VARIANT='main'
$env:RIGHT_VARIANT='baseline'
$env:REACTIVE_SIMULATOR='true'
node scripts/run-multi-seed-report.js
python scripts/analyze-paired-results.py
```

The 20 seed-level paired runs, aggregate and inference report are saved under `artifacts/comparisons/ieee-extension-reactive-20x200/`. This seed set was selected during manuscript preparation, not prospectively preregistered.

## Exploratory Policy Controls

The first ten replication seeds were also compared against threshold-based and no-action control variants:

```powershell
$env:SEEDS='50001,50003,50007,50011,50013,50017,50021,50023,50027,50031'
$env:MAX_TICKS='200'
$env:TICK_INTERVAL_MS='0'
$env:MATRIX_LABEL='ieee-extension-controls-10x200'
$env:LEFT_VARIANT='main'
$env:BASELINE_VARIANTS='hpa_like,no_action'
$env:REACTIVE_SIMULATOR='true'
node scripts/run-baseline-matrix.js
$env:COMPARISON_LABEL='ieee-extension-controls-10x200-main-vs-hpa_like'
python scripts/analyze-paired-results.py
$env:COMPARISON_LABEL='ieee-extension-controls-10x200-main-vs-no_action'
python scripts/analyze-paired-results.py
```

These post-hoc comparisons are exploratory, use ten shared seed labels, and have no multiplicity adjustment.

## Policy Ablation

Repeat the same command with `COMPARISON_LABEL='ieee-final-policy-ablation-reactive-10x200'` and `RIGHT_VARIANT='predictor_only'`. This compares the full DQN/LSTM configuration with the LSTM predictor and heuristic policy, using the same paired workload innovations and predictor-sampling stream.

## Migration-Stress Profile

The descriptive stress bundle uses five seeds and the `migration_stress` workload profile:

```powershell
$env:SEEDS='7,21,42,84,1337'
$env:MAX_TICKS='200'
$env:TICK_INTERVAL_MS='0'
$env:COMPARISON_LABEL='ieee-final-migration-stress-5x200'
$env:LEFT_VARIANT='main'
$env:RIGHT_VARIANT='baseline'
$env:REACTIVE_SIMULATOR='true'
$env:SIMULATOR_WORKLOAD_PROFILE='migration_stress'
node scripts/run-multi-seed-report.js
```

This stress profile is exploratory. Report migration and critical-state event counts explicitly; do not combine it with the normal-load primary comparison.

## Checks and Figures

Run `python scripts/render-manuscript-figures.py` to regenerate the IEEE figures from the 20-seed replication. Compile `artifacts/IEEE_PAPER.tex` with its neighboring BibTeX file `artifacts/IEEE_REFERENCES.bib`.

## Interpretation Limits

The reported confidence interval treats each seed-level run as one paired observation. The sign test is two-sided and exact conditional on non-tied pairs. Post-action MAE is an arithmetic mean of per-run bucket MAEs; the displayed `n` is the pooled tick-observation denominator. No cluster performance, live migration, physical energy, latency/SLO, or formal system safety outcome is measured. Random traces are reproducible from code and seed but are not exported as standalone replay files.
