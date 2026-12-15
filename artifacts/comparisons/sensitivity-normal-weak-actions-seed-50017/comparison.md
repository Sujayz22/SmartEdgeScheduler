# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50017-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.5716 | 8.421 | 60.6533 | 83.879 | 71.7 | 0 | 0 | 1 | 99.5 | 2 |
| baseline | 7.4455 | 9.4251 | 59.5283 | 69.2315 | 42.2 | 0 | 0 | 8 | 96 | 17 |

## Delta Notes

- MAE delta (left - right): -0.8739
- RMSE delta (left - right): -1.0041
- Avg battery delta (left - right): 14.6475
- Min battery delta (left - right): 29.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -7
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -1.1848
- Post-action MAE delta (left - right): 3.5215
- Intervention cost delta (left - right): -15
- Disruption cost delta (left - right): -15

## Action Counts

- Left: {"IGNORE":198,"RESIZE":2,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
