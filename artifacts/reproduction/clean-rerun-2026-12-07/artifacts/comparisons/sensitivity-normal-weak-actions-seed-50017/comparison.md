# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50017-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.5717 | 8.421 | 60.6532 | 83.879 | 71.7 | 0 | 0 | 2 | 99.5 | 4 |
| baseline | 7.4455 | 9.4251 | 59.5282 | 69.2315 | 42.2 | 0 | 0 | 16 | 96 | 34 |

## Delta Notes

- MAE delta (left - right): -0.8738
- RMSE delta (left - right): -1.0041
- Avg battery delta (left - right): 14.6475
- Min battery delta (left - right): 29.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -14
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -1.1848
- Post-action MAE delta (left - right): 3.5215
- Intervention cost delta (left - right): -30
- Disruption cost delta (left - right): -30

## Action Counts

- Left: {"IGNORE":396,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":366,"RESIZE":34,"MIGRATE":0}
