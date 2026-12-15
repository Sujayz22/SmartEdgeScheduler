# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50017-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.6503 | 12.707 | 64.5217 | 44.454 | 8.2 | 48 | 0 | 0 | 52 | 27 |
| baseline | 14.2572 | 17.7635 | 64.3086 | 41.668 | 9.2 | 80 | 0 | 5 | 17.5 | 25 |

## Delta Notes

- MAE delta (left - right): -4.6069
- RMSE delta (left - right): -5.0565
- Avg battery delta (left - right): 2.786
- Min battery delta (left - right): -1
- Battery critical ticks delta (left - right): -32
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 34.5
- Normal-period MAE delta (left - right): -5.3132
- Post-action MAE delta (left - right): -2.1383
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 8

## Action Counts

- Left: {"IGNORE":187,"RESIZE":6,"MIGRATE":7}
- Right: {"IGNORE":183,"RESIZE":13,"MIGRATE":4}
