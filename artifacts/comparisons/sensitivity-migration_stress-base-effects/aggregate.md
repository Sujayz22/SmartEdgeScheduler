# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.8235 | +/-0.4446 | 12.8651 | +/-0.4987 |
| baseline | 13.1978 | +/-0.5921 | 16.6232 | +/-0.6001 |

## Mean Delta

- MAE delta (left - right): -3.3743
- RMSE delta (left - right): -3.7582
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 10.3918 | 14.4899 | 13.3029 | 16.9945 | 36 | 33 |
| 50003 | 10.1857 | 12.9852 | 13.0121 | 16.7191 | 34 | 35 |
| 50007 | 9.3564 | 12.6499 | 12.336 | 16.3028 | 35 | 35 |
| 50011 | 10.044 | 13.7372 | 12.5961 | 17.158 | 36 | 36 |
| 50013 | 9.5734 | 13.0521 | 12.6183 | 16.6492 | 32 | 34 |
| 50017 | 9.613 | 13.2233 | 12.6659 | 16.6638 | 32 | 34 |
| 50021 | 10.1704 | 12.9704 | 13.4859 | 16.0436 | 36 | 34 |
| 50023 | 9.2961 | 12.4235 | 12.6195 | 15.325 | 35 | 34 |
| 50027 | 10.3273 | 13.5189 | 13.744 | 17.336 | 35 | 35 |
| 50031 | 9.277 | 12.9275 | 12.2698 | 17.0401 | 35 | 36 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 34.6 | +/-1.5055 | 52.2 |
| baseline | 34.6 | +/-0.9661 | 42.6 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 92.65 | 6.5 | 0 | 0 | 1.7 |
| baseline | 67.6 | 29.8 | 0 | 0 | 5.2 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 9.4103 | 11.0038 (n=510) | 9.8989 | 11.5528 |
| baseline | 13.2301 | 13.1021 (n=798) | 13.2742 | 12.0152 |

## Mean Action Counts Per Run

- main: {"IGNORE":183,"RESIZE":8.2,"MIGRATE":8.8,"totals":{"IGNORE":1830,"RESIZE":82,"MIGRATE":88}}
- baseline: {"IGNORE":173.4,"RESIZE":22.6,"MIGRATE":4,"totals":{"IGNORE":1734,"RESIZE":226,"MIGRATE":40}}
