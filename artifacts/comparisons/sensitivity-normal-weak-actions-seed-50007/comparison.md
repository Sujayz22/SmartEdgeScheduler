# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50007-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.0556 | 7.7753 | 62.1934 | 81.0465 | 62.1 | 0 | 0 | 0 | 100 | 7 |
| baseline | 6.9795 | 8.8474 | 61.1434 | 67.3425 | 34.5 | 0 | 0 | 7 | 96.5 | 21 |

## Delta Notes

- MAE delta (left - right): -0.9239
- RMSE delta (left - right): -1.0721
- Avg battery delta (left - right): 13.704
- Min battery delta (left - right): 27.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -7
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -0.8595
- Post-action MAE delta (left - right): -0.0127
- Intervention cost delta (left - right): -14
- Disruption cost delta (left - right): -14

## Action Counts

- Left: {"IGNORE":195,"RESIZE":4,"MIGRATE":1}
- Right: {"IGNORE":181,"RESIZE":18,"MIGRATE":1}
