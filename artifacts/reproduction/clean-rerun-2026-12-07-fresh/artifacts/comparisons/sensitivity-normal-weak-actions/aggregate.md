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
| 50001 | 7.0474 | 7.6328 | 8.8806 | 9.5335 | 7 | 25 |
| 50003 | 7.0844 | 7.8319 | 9.0434 | 9.7059 | 9 | 26 |
| 50007 | 6.0556 | 6.9795 | 7.7753 | 8.8474 | 7 | 21 |
| 50011 | 6.4693 | 7.3211 | 7.9723 | 9.0132 | 2 | 21 |
| 50013 | 7.3501 | 8.3144 | 9.1888 | 10.3431 | 7 | 23 |
| 50017 | 6.5716 | 7.4455 | 8.421 | 9.4251 | 2 | 17 |
| 50021 | 7.7326 | 8.191 | 9.6645 | 9.8981 | 12 | 22 |
| 50023 | 7.5943 | 8.7327 | 9.3537 | 10.6296 | 6 | 23 |
| 50027 | 7.6867 | 8.3137 | 9.6894 | 10.3791 | 7 | 25 |
| 50031 | 5.9593 | 6.896 | 7.5099 | 8.5764 | 5 | 18 |

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| main | 6.4 | +/-2.9889 | 6.8 |
| baseline | 22.1 | +/-2.9609 | 22.5 |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| main | 99.05 | 0 | 0 | 0 | 1.9 |
| baseline | 96.45 | 0 | 0 | 0 | 7.1 |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| main | 6.8402 | 8.3608 (n=180) | 8.3171 | 9.1 |
| baseline | 7.8173 | 7.6529 (n=651) | 7.6181 | 10.6067 |

## Mean Action Counts Per Run

- main: {"IGNORE":194,"RESIZE":5.8,"MIGRATE":0.2,"totals":{"IGNORE":1940,"RESIZE":58,"MIGRATE":2}}
- baseline: {"IGNORE":178.3,"RESIZE":21.5,"MIGRATE":0.2,"totals":{"IGNORE":1783,"RESIZE":215,"MIGRATE":2}}
