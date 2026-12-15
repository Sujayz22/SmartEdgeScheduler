# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50003-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3598 | 13.1164 | 66.2185 | 42.6635 | 7.8 | 66 | 0 | 2 | 33 | 26 |
| baseline | 14.4165 | 17.9613 | 66.4357 | 39.806 | 7.4 | 89 | 0 | 5 | 8.5 | 25 |

## Delta Notes

- MAE delta (left - right): -4.0567
- RMSE delta (left - right): -4.8449
- Avg battery delta (left - right): 2.8575
- Min battery delta (left - right): 0.4
- Battery critical ticks delta (left - right): -23
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 24.5
- Normal-period MAE delta (left - right): -5.1997
- Post-action MAE delta (left - right): -0.7362
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 5

## Action Counts

- Left: {"IGNORE":186,"RESIZE":8,"MIGRATE":6}
- Right: {"IGNORE":183,"RESIZE":13,"MIGRATE":4}
