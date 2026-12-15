# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50013-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4242 | 11.6908 | 69.7152 | 40.384 | 7.4 | 84 | 1 | 1 | 14 | 37 |
| baseline | 14.5446 | 17.4856 | 69.2281 | 38.1295 | 7.2 | 85 | 0 | 3 | 13.5 | 36 |

## Delta Notes

- MAE delta (left - right): -5.1204
- RMSE delta (left - right): -5.7948
- Avg battery delta (left - right): 2.2545
- Min battery delta (left - right): 0.2
- Battery critical ticks delta (left - right): -1
- Thermal violation ticks delta (left - right): 1
- False intervention delta (left - right): -2
- Safety score delta (left - right): 0.5
- Normal-period MAE delta (left - right): -6.468
- Post-action MAE delta (left - right): -2.1452
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":181,"RESIZE":10,"MIGRATE":9}
- Right: {"IGNORE":176,"RESIZE":18,"MIGRATE":6}
