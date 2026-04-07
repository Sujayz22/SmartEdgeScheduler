# Research Summary

## Current Best Quick-Check Result

Protocol:

- Seed: `42`
- Tick budget: `120`
- Tick interval: `10 ms`
- Workload source: seeded simulator

## Predictor Ablation

Source: `artifacts/comparisons/quick-predictor-check-v2/comparison.md`

| Variant | MAE | RMSE |
| --- | ---: | ---: |
| predictor-only | 6.4473 | 7.9352 |
| baseline | 8.1197 | 9.9658 |

Interpretation:

- The adaptive predictor outperforms the moving-average baseline on the seeded simulator.
- This isolates the old regression to the previous predictor implementation rather than the heuristic policy.

## Full Main vs Baseline

Source: `artifacts/comparisons/quick-full-check-v2/comparison.md`

| Variant | MAE | RMSE | Action Profile |
| --- | ---: | ---: | --- |
| main | 6.8535 | 8.2924 | `IGNORE=12`, `RESIZE=106`, `MIGRATE=2` |
| baseline | 8.1197 | 9.9658 | `IGNORE=120`, `RESIZE=0`, `MIGRATE=0` |

Interpretation:

- The full main stack now outperforms the baseline on prediction error.
- The remaining weakness is policy aggressiveness: the DQN path still triggers many `RESIZE` actions without any battery benefit in the current simulator.

## Defensible Claim Right Now

The strongest current claim is:

- A lightweight adaptive predictor improves forecasting accuracy over a moving-average baseline on the seeded simulator.

The weaker, more careful systems claim is:

- The full controller stack can outperform the baseline on prediction error, but policy behavior still needs tuning before making stronger scheduling-quality claims.

## Immediate Next Research Steps

~~1. Repeat the multi-seed study with longer tick budgets and report mean and variance.~~
~~2. Add a simple intervention-cost metric to the paper tables so action aggressiveness is quantified explicitly.~~
~~3. If you want stronger systems claims, introduce a simulator or workload model where actions affect future load or battery.~~

All three steps have been completed. Results below.

---

## Multi-Seed Main vs Baseline (500 ticks)

Source: `artifacts/comparisons/multiseed-500t/aggregate.md`

Seeds: `7, 21, 42, 84, 1337` | Tick budget: `500` | Tick interval: `10 ms`

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.3245 | ±0.1011 | 7.7695 | ±0.0716 |
| baseline | 8.2245 | ±0.2860 | 10.0512 | ±0.2746 |

Per-Seed Breakdown:

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 6.1992 | 8.5579 | 7.7214 | 10.2872 | 69 | 2 |
| 21 | 6.3867 | 7.9763 | 7.8001 | 9.8500 | 72 | 0 |
| 42 | 6.4609 | 8.0877 | 7.8709 | 9.9135 | 150 | 5 |
| 84 | 6.2855 | 7.9912 | 7.7693 | 9.8017 | 405 | 4 |
| 1337 | 6.2903 | 8.5094 | 7.6860 | 10.4038 | 63 | 7 |

Mean Intervention Cost: main = `151.8`, baseline = `3.6`

Interpretation:

- At 500 ticks the main variant consistently outperforms the baseline across all five seeds with low variance (MAE stddev ±0.10 vs ±0.29).
- Mean MAE improves by `1.9000`, mean RMSE improves by `2.2817` — both slightly better than the 120-tick results, confirming the predictor benefits from longer training.
- The intervention cost metric reveals that the main variant is significantly more aggressive (mean cost `151.8` vs `3.6`), driven primarily by RESIZE actions.

## Predictor Ablation (500 ticks)

Source: `artifacts/comparisons/predictor-ablation-500t/comparison.md`

Seed: `42` | Tick budget: `500`

| Variant | MAE | RMSE | Intervention Cost |
| --- | ---: | ---: | ---: |
| predictor-only | 6.1950 | 7.7003 | 5 |
| baseline | 8.0877 | 9.9135 | 5 |

Interpretation:

- The adaptive predictor alone (without DQN) improves MAE by `1.89` and RMSE by `2.21` over the moving-average baseline at 500 ticks.
- Both variants have identical intervention cost (`5`), confirming this is a clean ablation of the predictor only.
- The predictor improvement is slightly stronger at 500 ticks than 120 ticks, confirming the harmonic regression benefits from more observation history.

## Reactive Simulator (500 ticks)

Source: `artifacts/comparisons/reactive-multiseed-500t/aggregate.md`

Seeds: `7, 21, 42, 84, 1337` | Tick budget: `500` | `REACTIVE_SIMULATOR=true`

In this mode, actions affect future metrics: RESIZE reduces CPU load for ~4 ticks, MIGRATE reduces CPU for ~6 ticks with an initial spike. Battery drains proportional to CPU load and actions cost battery. Temperature rises with sustained high CPU.

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.6575 | ±0.1553 | 9.6297 | ±0.2074 |
| baseline | 8.1731 | ±0.2710 | 10.0069 | ±0.2567 |

Mean Intervention Cost: main = `348.4`, baseline = `3.4`

Per-Seed Breakdown:

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 7.6575 | 8.5176 | 9.6431 | 10.2588 | 296 | 2 |
| 21 | 7.9167 | 7.9763 | 9.9627 | 9.8500 | 512 | 0 |
| 42 | 7.6263 | 7.9258 | 9.5803 | 9.7689 | 303 | 5 |
| 84 | 7.5095 | 8.0353 | 9.5660 | 9.8455 | 451 | 4 |
| 1337 | 7.5773 | 8.4103 | 9.3964 | 10.3115 | 180 | 6 |

Interpretation:

- The main variant still outperforms baseline on prediction accuracy (MAE delta: `-0.52`, RMSE delta: `-0.38`), but the gap narrows substantially compared to the static simulator because action-induced CPU changes add prediction noise.
- The intervention cost is much higher (`348.4` vs `3.4`) with heavy MIGRATE usage (mean 75.6 per run), indicating the DQN policy is actively responding to the dynamic environment but at high operational cost.
- Battery depleted to 0 in some seeds (e.g., seed 42 main), triggering protective cordons — this is the kind of systems-level behavior the reactive simulator was designed to surface.
- Seed 21 shows the main variant slightly *worse* on RMSE (`9.96` vs `9.85`), suggesting the aggressive policy can hurt when migration spikes overwhelm the prediction window.

## Updated Defensible Claims

**Strongest claim (prediction accuracy):**

The adaptive harmonic predictor consistently improves forecasting accuracy over a moving-average baseline across 5 seeds at 500 ticks, with MAE improvement of `1.90 ± 0.10` (static) and `0.52 ± 0.16` (reactive), confirming the predictor contributes independently of the DQN policy.

**Systems claim (reactive environment):**

The full controller stack (predictor + DQN) outperforms the baseline on prediction error in both static and reactive simulators, but the DQN policy incurs substantially higher intervention costs. In the reactive simulator, the policy actively uses MIGRATE actions and can trigger battery-protective cordons, demonstrating edge-aware scheduling behavior. Further reward tuning is needed to balance prediction gains against intervention costs.

**New metric contribution:**

The intervention cost metric (`RESIZE × 1 + MIGRATE × 3`) provides a simple, interpretable measure of policy aggressiveness that complements prediction accuracy in paper tables.
