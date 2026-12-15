# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, 32749

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.2094 | +/-0.4057 | 8.9516 | +/-0.5157 |
| baseline | 8.321 | +/-0.2603 | 10.3416 | +/-0.362 |

## Mean Delta

- MAE delta (left - right): -1.1116
- RMSE delta (left - right): -1.39
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 7.8168 | 8.2614 | 9.5662 | 10.4375 | 9 | 20 |
| 21 | 7.2191 | 8.6436 | 8.7336 | 10.6667 | 4 | 18 |
| 42 | 6.981 | 8.0091 | 8.6042 | 10.018 | 8 | 18 |
| 84 | 6.7707 | 8.2034 | 8.5224 | 10.2903 | 3 | 17 |
| 1337 | 7.1325 | 8.217 | 9.0521 | 10.3209 | 8 | 17 |
| 2027 | 6.7391 | 8.1524 | 8.4102 | 9.6066 | 6 | 16 |
| 4099 | 6.7234 | 8.4786 | 8.4207 | 10.5817 | 4 | 16 |
| 8191 | 7.6093 | 8.4621 | 9.9597 | 10.4202 | 11 | 16 |
| 16381 | 7.6265 | 8.7766 | 9.1613 | 10.9088 | 6 | 16 |
| 32749 | 7.4754 | 8.0057 | 9.0856 | 10.1656 | 6 | 18 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 6.5 | +/-2.5055 | 6.7 |
| baseline | 17.2 | +/-1.3166 | 17.2 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 98.9 | 0 | 0 | 0 | 2.2 |
| baseline | 96.5 | 0 | 0 | 0 | 7 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.9627 | 9.6261 (n=189) | 9.5311 | 18.86 |
| baseline | 8.028 | 9.2038 (n=516) | 9.2038 | n/a |

## Mean Action Counts Per Run

- main: {"IGNORE":193.7,"RESIZE":6.2,"MIGRATE":0.1,"totals":{"IGNORE":1937,"RESIZE":62,"MIGRATE":1}}
- baseline: {"IGNORE":182.8,"RESIZE":17.2,"MIGRATE":0,"totals":{"IGNORE":1828,"RESIZE":172,"MIGRATE":0}}
