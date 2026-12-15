# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50031-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5042 | 12.1154 | 69.8923 | 39.136 | 5.5 | 84 | 3 | 1 | 11 | 40 |
| baseline | 14.2824 | 17.3226 | 69.2882 | 37.6985 | 7.5 | 90 | 0 | 3 | 8.5 | 36 |

## Delta Notes

- MAE delta (left - right): -4.7782
- RMSE delta (left - right): -5.2072
- Avg battery delta (left - right): 1.4375
- Min battery delta (left - right): -2
- Battery critical ticks delta (left - right): -6
- Thermal violation ticks delta (left - right): 3
- False intervention delta (left - right): -2
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -6.1998
- Post-action MAE delta (left - right): -0.6506
- Intervention cost delta (left - right): 4
- Disruption cost delta (left - right): 16

## Action Counts

- Left: {"IGNORE":184,"RESIZE":4,"MIGRATE":12}
- Right: {"IGNORE":176,"RESIZE":18,"MIGRATE":6}
