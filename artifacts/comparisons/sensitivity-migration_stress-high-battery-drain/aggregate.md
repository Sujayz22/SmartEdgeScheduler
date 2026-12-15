# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.9475 | +/-0.4516 | 12.9101 | +/-0.5467 |
| baseline | 13.911 | +/-0.5287 | 17.2538 | +/-0.5218 |

## Mean Delta

- MAE delta (left - right): -3.9635
- RMSE delta (left - right): -4.3436
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 10.3885 | 15.187 | 13.2095 | 17.8377 | 27 | 27 |
| 50003 | 10.3598 | 13.9452 | 13.1164 | 17.7397 | 26 | 28 |
| 50007 | 9.4835 | 13.6945 | 12.4023 | 17.2893 | 26 | 27 |
| 50011 | 9.971 | 13.8897 | 12.5654 | 17.1531 | 27 | 28 |
| 50013 | 9.5248 | 13.8334 | 12.4578 | 17.3763 | 26 | 29 |
| 50017 | 9.7551 | 13.8256 | 12.7597 | 17.4542 | 26 | 28 |
| 50021 | 10.4758 | 13.7223 | 13.7482 | 16.5604 | 29 | 26 |
| 50023 | 9.5894 | 13.2463 | 12.7979 | 16.1582 | 28 | 27 |
| 50027 | 10.5255 | 14.2994 | 13.801 | 17.5815 | 29 | 27 |
| 50031 | 9.4017 | 13.4663 | 12.2432 | 17.3875 | 26 | 29 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 27 | +/-1.2472 | 39.8 |
| baseline | 27.6 | +/-0.9661 | 34.2 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 46.6 | 52.6 | 0 | 0 | 1.6 |
| baseline | 23.9 | 67.1 | 1.4 | 0 | 4 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.6087 | 11.1663 (n=426) | 9.8978 | 12.0969 |
| baseline | 14.4866 | 12.574 (n=630) | 12.7202 | 11.3301 |

## Mean Action Counts Per Run

- main: {"IGNORE":185.8,"RESIZE":7.8,"MIGRATE":6.4,"totals":{"IGNORE":1858,"RESIZE":78,"MIGRATE":64}}
- baseline: {"IGNORE":179,"RESIZE":17.7,"MIGRATE":3.3,"totals":{"IGNORE":1790,"RESIZE":177,"MIGRATE":33}}
