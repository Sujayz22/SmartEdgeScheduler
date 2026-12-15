# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50017-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.8719 | 12.2049 | 68.5868 | 42.322 | 8.4 | 66 | 0 | 1 | 33.5 | 38 |
| baseline | 15.3085 | 18.0568 | 68.1617 | 38.3015 | 7.6 | 90 | 0 | 5 | 7.5 | 36 |

## Delta Notes

- MAE delta (left - right): -5.4366
- RMSE delta (left - right): -5.8519
- Avg battery delta (left - right): 4.0205
- Min battery delta (left - right): 0.8
- Battery critical ticks delta (left - right): -24
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 26
- Normal-period MAE delta (left - right): -7.1878
- Post-action MAE delta (left - right): -0.8448
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":182,"RESIZE":8,"MIGRATE":10}
- Right: {"IGNORE":176,"RESIZE":18,"MIGRATE":6}
