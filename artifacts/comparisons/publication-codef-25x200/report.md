# CODEF Experiment 3 Trace Replay (25 Non-Overlapping 200-Tick Windows)

Semi-synthetic replay: exogenous CPU trace from CODEF Experiment 3 (`data/normalized/codef-experiment3-worker.csv`); action effects, battery, and thermal transitions remain simulator-modeled.

## All 25 Windows (5,000 ticks)

| Variant | Causal MAE +/- SD | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |
|---|---:|---:|---:|---:|---:|---:|
| action_conditioned | 7.9045 +/- 3.7782 | 10.7459 (496) | 6.3689 +/- 2.1573 | 12 | 98.98 | 99/67 |
| main | 8.0998 +/- 4.0193 | 12.3266 (487) | 6.2505 +/- 2.0068 | 11.24 | 99.1 | 104/59 |
| baseline | 9.7584 +/- 5.7337 | 12.7206 (931) | 8.5744 +/- 4.8241 | 13.2 | 98.2 | 303/9 |
| hpa_like | 9.9141 +/- 5.9165 | 13.2369 (856) | 8.6923 +/- 4.9577 | 11.52 | 100 | 288/0 |
| no_action | 10.9304 +/- 7.1259 | 21.5565 (247) | 9.5681 +/- 6.0255 | 9.96 | 97.86 | 0/83 |

## Active Bursty Windows (11 windows: w01, w02, w03, w04, w05, w06, w07, w08, w23, w24, w25)

| Variant | Causal MAE +/- SD | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |
|---|---:|---:|---:|---:|---:|---:|
| action_conditioned | 11.7863 +/- 1.3068 | 10.7459 (496) | 8.2936 +/- 1.1735 | 27.2727 | 97.6818 | 99/67 |
| main | 12.2166 +/- 1.5608 | 12.3266 (487) | 8.0211 +/- 0.9838 | 25.5455 | 97.9545 | 104/59 |
| baseline | 15.8446 +/- 1.5262 | 12.7328 (925) | 13.6768 +/- 1.2618 | 29.8182 | 96 | 301/9 |
| hpa_like | 16.192 +/- 1.6664 | 13.2369 (856) | 13.9382 +/- 1.3436 | 26.1818 | 100 | 288/0 |
| no_action | 18.5017 +/- 2.3342 | 21.5565 (247) | 15.9289 +/- 2.1298 | 22.6364 | 95.1364 | 0/83 |

## Low-Load Windows (14 windows)

| Variant | Causal MAE +/- SD | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |
|---|---:|---:|---:|---:|---:|
| action_conditioned | 4.8545 +/- 1.5072 | 4.8567 +/- 1.3913 | 0 | 100 | 0/0 |
| main | 4.8651 +/- 1.5302 | 4.8593 +/- 1.3977 | 0 | 100 | 0/0 |
| baseline | 4.9764 +/- 1.712 | 4.5654 +/- 1.5493 | 0.1429 | 99.9286 | 2/0 |
| hpa_like | 4.9815 +/- 1.7139 | 4.5704 +/- 1.5506 | 0 | 100 | 0/0 |
| no_action | 4.9815 +/- 1.7139 | 4.5704 +/- 1.5506 | 0 | 100 | 0/0 |
