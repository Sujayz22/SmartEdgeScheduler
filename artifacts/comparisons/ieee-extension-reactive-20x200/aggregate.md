# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031, 50033, 50037, 50041, 50047, 50051, 50053, 50057, 50059, 50063, 50069

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.0608 | +/-0.629 | 8.8565 | +/-0.7356 |
| baseline | 8.1894 | +/-0.5394 | 10.1789 | +/-0.6503 |

## Mean Delta

- MAE delta (left - right): -1.1286
- RMSE delta (left - right): -1.3224
- MAE seed wins: main=20, baseline=0, ties=0
- RMSE seed wins: main=20, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 7.5897 | 8.5269 | 9.4466 | 10.7233 | 7 | 20 |
| 50003 | 7.1198 | 8.0976 | 9.2287 | 10.4643 | 8 | 18 |
| 50007 | 6.3674 | 7.3827 | 8.1978 | 9.1313 | 7 | 15 |
| 50011 | 6.4809 | 8.483 | 7.9572 | 10.5627 | 2 | 18 |
| 50013 | 7.8848 | 8.7945 | 9.6088 | 10.8591 | 5 | 17 |
| 50017 | 6.4688 | 7.7175 | 8.0939 | 9.5839 | 1 | 14 |
| 50021 | 7.8788 | 8.471 | 9.7594 | 10.42 | 10 | 17 |
| 50023 | 7.8154 | 9.5199 | 9.8205 | 11.7233 | 5 | 17 |
| 50027 | 8.0168 | 8.3838 | 10.1264 | 10.5344 | 6 | 19 |
| 50031 | 5.8914 | 7.3167 | 7.4771 | 9.1879 | 4 | 14 |
| 50033 | 7.007 | 7.7128 | 8.6911 | 9.5198 | 5 | 18 |
| 50037 | 7.3469 | 8.1412 | 9.0081 | 10.0367 | 7 | 18 |
| 50041 | 6.389 | 8.7304 | 8.1552 | 10.689 | 3 | 18 |
| 50047 | 6.7334 | 7.8194 | 8.3061 | 9.7247 | 1 | 15 |
| 50051 | 7.8499 | 8.3794 | 9.763 | 10.5419 | 8 | 19 |
| 50053 | 6.6761 | 8.0467 | 8.4021 | 10.3121 | 3 | 17 |
| 50057 | 6.8108 | 7.4914 | 8.6167 | 9.3263 | 5 | 16 |
| 50059 | 6.4723 | 7.9392 | 8.449 | 9.7567 | 4 | 16 |
| 50063 | 7.1807 | 8.2417 | 9.0092 | 10.0642 | 9 | 17 |
| 50069 | 7.2351 | 8.5922 | 9.0127 | 10.4154 | 4 | 17 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 5.2 | +/-2.5464 | 5.4 |
| baseline | 17 | +/-1.6222 | 17.1 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 99.3 | 0 | 0 | 0 | 1.4 |
| baseline | 96.75 | 0 | 0 | 0 | 6.5 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.9241 | 8.8229 (n=300) | 8.663 | 15.2966 |
| baseline | 7.9258 | 8.974 (n=1014) | 8.9563 | 14.1 |

## Mean Action Counts Per Run

- main: {"IGNORE":195,"RESIZE":4.9,"MIGRATE":0.1,"totals":{"IGNORE":3900,"RESIZE":98,"MIGRATE":2}}
- baseline: {"IGNORE":183.1,"RESIZE":16.85,"MIGRATE":0.05,"totals":{"IGNORE":3662,"RESIZE":337,"MIGRATE":1}}
