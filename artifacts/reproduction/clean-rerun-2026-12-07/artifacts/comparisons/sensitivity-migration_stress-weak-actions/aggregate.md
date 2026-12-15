# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.801 | +/-0.3565 | 12.2472 | +/-0.4094 |
| baseline | 14.6873 | +/-0.3884 | 17.5728 | +/-0.387 |

## Mean Delta

- MAE delta (left - right): -4.8863
- RMSE delta (left - right): -5.3257
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 9.605 | 14.791 | 12.0532 | 17.9736 | 39 | 37 |
| 50003 | 10.1161 | 14.9377 | 12.7163 | 17.5807 | 39 | 37 |
| 50007 | 9.7218 | 14.4193 | 12.0703 | 17.3155 | 37 | 37 |
| 50011 | 9.669 | 15.0287 | 11.9543 | 17.8299 | 38 | 37 |
| 50013 | 9.4242 | 14.5446 | 11.6908 | 17.4856 | 37 | 36 |
| 50017 | 9.8719 | 15.3085 | 12.2049 | 18.0568 | 38 | 36 |
| 50021 | 10.5721 | 14.7623 | 13.0552 | 17.4477 | 38 | 37 |
| 50023 | 10.0366 | 13.9785 | 12.5752 | 16.7913 | 39 | 38 |
| 50027 | 9.4892 | 14.82 | 12.0362 | 17.9247 | 40 | 37 |
| 50031 | 9.5042 | 14.2824 | 12.1154 | 17.3226 | 40 | 36 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 38.5 | +/-1.0801 | 59.1 |
| baseline | 36.8 | +/-0.6325 | 49.2 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 17.25 | 80.7 | 0 | 0.9 | 1.4 |
| baseline | 7.5 | 90.7 | 0 | 0 | 3.6 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 8.5845 | 13.1356 (n=537) | 11.9955 | 14.0121 |
| baseline | 14.8902 | 14.3366 (n=732) | 14.2646 | 14.5542 |

## Mean Action Counts Per Run

- main: {"IGNORE":182.1,"RESIZE":7.6,"MIGRATE":10.3,"totals":{"IGNORE":1821,"RESIZE":76,"MIGRATE":103}}
- baseline: {"IGNORE":175.6,"RESIZE":18.2,"MIGRATE":6.2,"totals":{"IGNORE":1756,"RESIZE":182,"MIGRATE":62}}
