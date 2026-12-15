# Multi-Seed Comparison

- Left variant: `main`
- Right variant: `baseline`
- Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.9551 | +/-0.6594 | 8.7499 | +/-0.7874 |
| baseline | 7.7659 | +/-0.6159 | 9.6351 | +/-0.6913 |

## Mean Delta

- MAE delta (left - right): -0.8107
- RMSE delta (left - right): -0.8853
- MAE seed wins: main=10, baseline=0, ties=0
- RMSE seed wins: main=10, baseline=0, ties=0

## Per-Seed Breakdown

| Seed | main MAE | baseline MAE | main RMSE | baseline RMSE | main Cost | baseline Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50001 | 7.0474 | 7.6328 | 8.8806 | 9.5335 | 14 | 50 |
| 50003 | 7.0844 | 7.8319 | 9.0434 | 9.7059 | 18 | 52 |
| 50007 | 6.0556 | 6.9795 | 7.7753 | 8.8474 | 14 | 42 |
| 50011 | 6.4693 | 7.3211 | 7.9723 | 9.0132 | 4 | 42 |
| 50013 | 7.3501 | 8.3144 | 9.1888 | 10.3431 | 14 | 46 |
| 50017 | 6.5717 | 7.4455 | 8.421 | 9.4251 | 4 | 34 |
| 50021 | 7.7326 | 8.191 | 9.6645 | 9.8981 | 24 | 44 |
| 50023 | 7.5943 | 8.7327 | 9.3537 | 10.6296 | 12 | 46 |
| 50027 | 7.6867 | 8.3138 | 9.6894 | 10.3791 | 14 | 50 |
| 50031 | 5.9593 | 6.896 | 7.5099 | 8.5764 | 10 | 36 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 12.8 | +/-5.9777 | 13.6 |
| baseline | 44.2 | +/-5.9217 | 45 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 99.05 | 0 | 0 | 0 | 3.8 |
| baseline | 96.45 | 0 | 0 | 0 | 14.2 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.8402 | 8.3608 (n=360) | 8.3171 | 9.1 |
| baseline | 7.8173 | 7.6529 (n=1302) | 7.6181 | 10.6067 |

## Mean Action Counts Per Run

- main: {"IGNORE":388,"RESIZE":11.6,"MIGRATE":0.4,"totals":{"IGNORE":3880,"RESIZE":116,"MIGRATE":4}}
- baseline: {"IGNORE":356.6,"RESIZE":43,"MIGRATE":0.4,"totals":{"IGNORE":3566,"RESIZE":430,"MIGRATE":4}}
