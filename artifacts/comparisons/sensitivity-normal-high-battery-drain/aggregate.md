# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.1514 | +/-0.7865 | 8.9716 | +/-0.9431 |
| baseline | 8.2694 | +/-0.6694 | 10.319 | +/-0.8024 |

## Mean Delta

- MAE delta (left - right): -1.118
- RMSE delta (left - right): -1.3474
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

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

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 5.5 | +/-2.7183 | 5.9 |
| baseline | 16.9 | +/-2.0248 | 17.1 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 99.2 | 0 | 0 | 0 | 1.6 |
| baseline | 95.65 | 1.3 | 0 | 0 | 6.1 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.0127 | 8.7618 (n=153) | 8.4419 | 15.2966 |
| baseline | 7.9824 | 9.1424 (n=501) | 9.107 | 14.1 |

## Mean Action Counts Per Run

- main: {"IGNORE":194.9,"RESIZE":4.9,"MIGRATE":0.2,"totals":{"IGNORE":1949,"RESIZE":49,"MIGRATE":2}}
- baseline: {"IGNORE":183.3,"RESIZE":16.6,"MIGRATE":0.1,"totals":{"IGNORE":1833,"RESIZE":166,"MIGRATE":1}}
