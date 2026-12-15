# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `predictor_only`
- Seeds: 7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, 32749

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 7.2094 | +/-0.4057 | 8.9516 | +/-0.5157 |
| predictor_only | 7.6463 | +/-0.441 | 9.5448 | +/-0.5276 |

## Mean Delta

- MAE delta (left - right): -0.4369
- RMSE delta (left - right): -0.5932
- MAE seed wins: main=9, predictor_only=1, ties=0
- RMSE seed wins: main=10, predictor_only=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | predictor_only MAE | main RMSE | predictor_only RMSE | main Cost | predictor_only Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 7.8168 | 8.0195 | 9.5662 | 9.9179 | 9 | 20 |
| 21 | 7.2191 | 7.2518 | 8.7336 | 9.1752 | 4 | 18 |
| 42 | 6.981 | 7.1809 | 8.6042 | 9.039 | 8 | 18 |
| 84 | 6.7707 | 7.9725 | 8.5224 | 10.0717 | 3 | 18 |
| 1337 | 7.1325 | 7.0942 | 9.0521 | 9.161 | 8 | 18 |
| 2027 | 6.7391 | 7.2122 | 8.4102 | 8.6573 | 6 | 16 |
| 4099 | 6.7234 | 7.7898 | 8.4207 | 9.7623 | 4 | 16 |
| 8191 | 7.6093 | 8.1655 | 9.9597 | 10.3056 | 11 | 17 |
| 16381 | 7.6265 | 8.2286 | 9.1613 | 9.9012 | 6 | 17 |
| 32749 | 7.4754 | 7.548 | 9.0856 | 9.4568 | 6 | 18 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 6.5 | +/-2.5055 | 6.7 |
| predictor_only | 17.6 | +/-1.1738 | 17.6 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 98.9 | 0 | 0 | 0 | 2.2 |
| predictor_only | 96.6 | 0 | 0 | 0 | 6.8 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.9627 | 9.6261 (n=189) | 9.5311 | 18.86 |
| predictor_only | 7.4264 | 8.2826 (n=528) | 8.2826 | n/a |

## Mean Action Counts Per Run

- main: {"IGNORE":193.7,"RESIZE":6.2,"MIGRATE":0.1,"totals":{"IGNORE":1937,"RESIZE":62,"MIGRATE":1}}
- predictor_only: {"IGNORE":182.4,"RESIZE":17.6,"MIGRATE":0,"totals":{"IGNORE":1824,"RESIZE":176,"MIGRATE":0}}
