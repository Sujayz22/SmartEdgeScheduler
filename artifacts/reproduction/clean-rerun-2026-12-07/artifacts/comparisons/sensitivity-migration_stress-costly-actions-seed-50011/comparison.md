# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50011-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.8295 | 12.3139 | 65.4953 | 44.555 | 11.1 | 66 | 0 | 2 | 33 | 26 |
| baseline | 14.3465 | 17.55 | 65.1161 | 40.27 | 8.3 | 84 | 0 | 4 | 14 | 25 |

## Delta Notes

- MAE delta (left - right): -4.517
- RMSE delta (left - right): -5.2361
- Avg battery delta (left - right): 4.285
- Min battery delta (left - right): 2.8
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 19
- Normal-period MAE delta (left - right): -5.7058
- Post-action MAE delta (left - right): -0.3764
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":183,"RESIZE":13,"MIGRATE":4}
