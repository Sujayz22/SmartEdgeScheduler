# Safety Mask Results - 2026-08-26

## Patch Summary

Implemented the first dissertation-readiness move:

- DQN epsilon exploration now goes through `normalizeChosenAction()` and the shared cooldown path.
- Metrics summaries now report safety and control-quality measures:
  - battery critical ticks
  - battery depletion ticks
  - first low-battery tick
  - first battery-depletion tick
  - battery deficit area
  - max temperature
  - thermal violation ticks
  - load violation ticks
  - false migration/resize/intervention counts
  - disruption cost
  - safety score
- Comparison CSV/Markdown reports include the new safety fields.
- Multi-seed aggregate JSON/Markdown includes mean safety metrics.
- Added `QUIET_ARTIFACT=true` for simulation runs without tick-log flooding.
- Added `npm test` using Node's built-in test runner.

## Tests

Command:

- `npm test`

Result:

- `3` tests passed.

Covered:

- epsilon exploration respects the safety mask in low-load states
- cooldown applies after action masking
- metrics summary reports survival and false-intervention metrics

## Post-Patch Reactive Simulation

Command family:

- `SEEDS=7,21,42,84,1337`
- `MAX_TICKS=200`
- `TICK_INTERVAL_MS=1`
- `COMPARISON_LABEL=research-reactive-200t-safety-mask`
- `LEFT_VARIANT=main`
- `RIGHT_VARIANT=baseline`
- `REACTIVE_SIMULATOR=true`
- `QUIET_ARTIFACT=true`

Aggregate:

- Main MAE: `7.1579`
- Baseline MAE: `8.3234`
- MAE delta: `-1.1655`
- Main RMSE: `8.8933`
- Baseline RMSE: `10.3448`
- RMSE delta: `-1.4515`
- MAE wins: `5/5`
- RMSE wins: `5/5`
- Main intervention cost: `5.2`
- Baseline intervention cost: `16.8`
- Main safety score: `99.4`
- Baseline safety score: `96.8`
- Main false interventions: `1.2`
- Baseline false interventions: `6.4`
- Main battery critical ticks: `0`
- Baseline battery critical ticks: `0`

Interpretation:

The single exploration safety fix removed pathological MIGRATE behavior in this 200-tick reactive protocol. The previous run had `25` average migrations per main run, MAE `11.383`, intervention cost `89.6`, and battery depletion in multiple seeds. The safety-masked run has `0` migrations, lower prediction error, lower intervention cost, and no battery-critical ticks.

## Post-Patch Static Simulation

Command family:

- `SEEDS=7,21,42,84,1337`
- `MAX_TICKS=200`
- `TICK_INTERVAL_MS=1`
- `COMPARISON_LABEL=research-static-200t-safety-mask`
- `LEFT_VARIANT=main`
- `RIGHT_VARIANT=baseline`
- `REACTIVE_SIMULATOR=false`
- `QUIET_ARTIFACT=true`

Aggregate:

- Main MAE: `6.826`
- Baseline MAE: `8.5212`
- MAE delta: `-1.6952`
- Main RMSE: `8.5319`
- Baseline RMSE: `10.3471`
- RMSE delta: `-1.8152`
- MAE wins: `5/5`
- RMSE wins: `5/5`
- Main intervention cost: `6`
- Baseline intervention cost: `22.6`
- Main false interventions: `1.2`
- Baseline false interventions: `9.4`

Interpretation:

Static mode still only supports forecasting and intervention-quality claims, not causal scheduling benefit. But the patch substantially improves policy discipline: post-patch main has no migrations and far fewer false interventions.

## Dissertation Implication

This is the first genuinely positive systems result:

> A safety shield around learned exploration converts the controller from an unsafe reactive policy into a lower-error, lower-intervention, higher-safety policy on the current simulator.

This should become an explicit ablation:

1. unconstrained DQN exploration
2. safety-masked DQN exploration
3. heuristic baseline
4. no-action baseline
5. future action-aware predictor/safety-budget controller

## Next Research Patch

Add explicit baseline profiles:

- `no_action`
- `hpa_like`
- `conservative_heuristic`
- `oracle_predictor`

Then generate dissertation tables from raw manifests rather than hand-maintained docs.
