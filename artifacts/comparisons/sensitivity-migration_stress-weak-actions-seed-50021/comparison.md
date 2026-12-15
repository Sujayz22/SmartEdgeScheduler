# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50021-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.5721 | 13.0552 | 70.123 | 37.1325 | 5.9 | 87 | 2 | 4 | 8 | 38 |
| baseline | 14.7623 | 17.4477 | 69.6497 | 36.9255 | 4.7 | 97 | 0 | 4 | 1 | 37 |

## Delta Notes

- MAE delta (left - right): -4.1902
- RMSE delta (left - right): -4.3925
- Avg battery delta (left - right): 0.207
- Min battery delta (left - right): 1.2
- Battery critical ticks delta (left - right): -10
- Thermal violation ticks delta (left - right): 2
- False intervention delta (left - right): 0
- Safety score delta (left - right): 7
- Normal-period MAE delta (left - right): -5.5101
- Post-action MAE delta (left - right): -1.0968
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":180,"RESIZE":11,"MIGRATE":9}
- Right: {"IGNORE":175,"RESIZE":19,"MIGRATE":6}
