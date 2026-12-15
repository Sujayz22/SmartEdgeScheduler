# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50013-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5248 | 12.4578 | 65.3188 | 44.508 | 7.6 | 48 | 0 | 1 | 51.5 | 26 |
| baseline | 14.1834 | 17.5095 | 65.5765 | 38.7 | 7.5 | 85 | 0 | 4 | 13 | 25 |

## Delta Notes

- MAE delta (left - right): -4.6586
- RMSE delta (left - right): -5.0517
- Avg battery delta (left - right): 5.808
- Min battery delta (left - right): 0.1
- Battery critical ticks delta (left - right): -37
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 38.5
- Normal-period MAE delta (left - right): -5.1939
- Post-action MAE delta (left - right): -3.1408
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 5

## Action Counts

- Left: {"IGNORE":186,"RESIZE":8,"MIGRATE":6}
- Right: {"IGNORE":183,"RESIZE":13,"MIGRATE":4}
