# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 7, 21, 42, 84, 1337

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.7494 | +/-0.2492 | 12.6176 | +/-0.4192 |
| baseline | 13.2553 | +/-0.3408 | 16.5958 | +/-0.4191 |

## Mean Delta

- MAE delta (left - right): -3.5059
- RMSE delta (left - right): -3.9782
- MAE seed wins: main=5, baseline=0, ties=0
- RMSE seed wins: main=5, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 9.5222 | 13.1585 | 11.9884 | 16.3566 | 34 | 34 |
| 21 | 9.7346 | 12.9519 | 12.723 | 16.2254 | 38 | 33 |
| 42 | 10.1246 | 13.3963 | 13.0175 | 17.2879 | 38 | 36 |
| 84 | 9.5298 | 12.9914 | 12.4263 | 16.4411 | 36 | 34 |
| 1337 | 9.8359 | 13.7784 | 12.933 | 16.6681 | 36 | 33 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 36.4 | +/-1.6733 | 54.8 |
| baseline | 34 | +/-1.2247 | 41.2 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 87.3 | 11.4 | 0 | 0 | 2.6 |
| baseline | 67.3 | 30 | 0 | 0 | 5.4 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.2667 | 11.1249 (n=270) | 11.0845 | 11.2477 |
| baseline | 13.486 | 12.9276 (n=402) | 13.1157 | 11.6152 |

## Mean Action Counts Per Run

- main: {"IGNORE":182,"RESIZE":8.8,"MIGRATE":9.2,"totals":{"IGNORE":910,"RESIZE":44,"MIGRATE":46}}
- baseline: {"IGNORE":173.2,"RESIZE":23.2,"MIGRATE":3.6,"totals":{"IGNORE":866,"RESIZE":116,"MIGRATE":18}}
