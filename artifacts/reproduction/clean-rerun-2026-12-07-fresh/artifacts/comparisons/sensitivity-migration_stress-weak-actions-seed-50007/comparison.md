# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50007-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.7218 | 12.0703 | 69.8055 | 43.4405 | 9.7 | 74 | 1 | 0 | 24.5 | 37 |
| baseline | 14.4193 | 17.3155 | 69.0263 | 36.9615 | 5.3 | 96 | 0 | 4 | 2 | 37 |

## Delta Notes

- MAE delta (left - right): -4.6975
- RMSE delta (left - right): -5.2452
- Avg battery delta (left - right): 6.479
- Min battery delta (left - right): 4.4
- Battery critical ticks delta (left - right): -22
- Thermal violation ticks delta (left - right): 1
- False intervention delta (left - right): -4
- Safety score delta (left - right): 22.5
- Normal-period MAE delta (left - right): -6.0574
- Post-action MAE delta (left - right): -0.7123
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":185,"RESIZE":4,"MIGRATE":11}
- Right: {"IGNORE":175,"RESIZE":19,"MIGRATE":6}
