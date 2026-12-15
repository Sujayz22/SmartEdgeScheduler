# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50023-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.9337 | 13.3719 | 65.7813 | 48.344 | 12.5 | 53 | 0 | 1 | 46.5 | 25 |
| baseline | 13.5193 | 16.2009 | 65.3381 | 41.7275 | 6.7 | 80 | 0 | 6 | 17 | 24 |

## Delta Notes

- MAE delta (left - right): -3.5856
- RMSE delta (left - right): -2.829
- Avg battery delta (left - right): 6.6165
- Min battery delta (left - right): 5.8
- Battery critical ticks delta (left - right): -27
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 29.5
- Normal-period MAE delta (left - right): -4.0075
- Post-action MAE delta (left - right): -1.0052
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 11

## Action Counts

- Left: {"IGNORE":187,"RESIZE":7,"MIGRATE":6}
- Right: {"IGNORE":178,"RESIZE":21,"MIGRATE":1}
