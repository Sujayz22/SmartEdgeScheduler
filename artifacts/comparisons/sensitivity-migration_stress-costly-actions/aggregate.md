# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.976 | +/-0.4717 | 12.9191 | +/-0.5581 |
| baseline | 14.2342 | +/-0.5659 | 17.4873 | +/-0.5868 |

## Mean Delta

- MAE delta (left - right): -4.2582
- RMSE delta (left - right): -4.5682
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 10.666 | 15.5597 | 13.2661 | 18.0932 | 25 | 24 |
| 50003 | 10.3598 | 14.4165 | 13.1164 | 17.9613 | 26 | 25 |
| 50007 | 9.4835 | 13.8378 | 12.4023 | 17.3469 | 26 | 26 |
| 50011 | 9.8295 | 14.3465 | 12.3139 | 17.55 | 26 | 25 |
| 50013 | 9.5248 | 14.1834 | 12.4578 | 17.5095 | 26 | 25 |
| 50017 | 9.6503 | 14.2572 | 12.707 | 17.7635 | 27 | 25 |
| 50021 | 10.3712 | 13.8434 | 13.607 | 16.7759 | 26 | 24 |
| 50023 | 9.9337 | 13.5193 | 13.3719 | 16.2009 | 25 | 24 |
| 50027 | 10.5394 | 14.544 | 13.705 | 17.8769 | 26 | 24 |
| 50031 | 9.4017 | 13.8345 | 12.2432 | 17.7947 | 26 | 27 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 25.9 | +/-0.5676 | 37.9 |
| baseline | 24.9 | +/-0.9944 | 30.7 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 37.25 | 61.9 | 0 | 0 | 1.7 |
| baseline | 14.75 | 83.3 | 0 | 0 | 3.9 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.6531 | 11.1926 (n=417) | 9.9923 | 12.0212 |
| baseline | 14.8553 | 12.5716 (n=573) | 12.7095 | 11.2219 |

## Mean Action Counts Per Run

- main: {"IGNORE":186.1,"RESIZE":7.9,"MIGRATE":6,"totals":{"IGNORE":1861,"RESIZE":79,"MIGRATE":60}}
- baseline: {"IGNORE":180.9,"RESIZE":16.2,"MIGRATE":2.9,"totals":{"IGNORE":1809,"RESIZE":162,"MIGRATE":29}}
