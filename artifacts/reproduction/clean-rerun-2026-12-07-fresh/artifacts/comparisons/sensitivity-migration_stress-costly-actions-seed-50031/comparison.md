# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50031-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4017 | 12.2432 | 65.5907 | 44.2475 | 10.2 | 66 | 0 | 2 | 33 | 26 |
| baseline | 13.8345 | 17.7947 | 64.8664 | 38.9815 | 5.4 | 84 | 0 | 4 | 14 | 27 |

## Delta Notes

- MAE delta (left - right): -4.4328
- RMSE delta (left - right): -5.5515
- Avg battery delta (left - right): 5.266
- Min battery delta (left - right): 4.8
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 19
- Normal-period MAE delta (left - right): -5.4598
- Post-action MAE delta (left - right): -1.0497
- Intervention cost delta (left - right): -1
- Disruption cost delta (left - right): 3

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":183,"RESIZE":12,"MIGRATE":5}
