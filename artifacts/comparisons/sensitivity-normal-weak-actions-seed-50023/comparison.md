# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50023-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.5943 | 9.3537 | 61.0042 | 80 | 63.9 | 0 | 0 | 4 | 98 | 6 |
| baseline | 8.7327 | 10.6296 | 59.7295 | 67.029 | 30.7 | 0 | 0 | 13 | 93.5 | 23 |

## Delta Notes

- MAE delta (left - right): -1.1384
- RMSE delta (left - right): -1.2759
- Avg battery delta (left - right): 12.971
- Min battery delta (left - right): 33.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -9
- Safety score delta (left - right): 4.5
- Normal-period MAE delta (left - right): -1.2326
- Post-action MAE delta (left - right): 0.6944
- Intervention cost delta (left - right): -17
- Disruption cost delta (left - right): -17

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":177,"RESIZE":23,"MIGRATE":0}
