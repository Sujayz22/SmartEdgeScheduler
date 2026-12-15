# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50021-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.1704 | 13.4859 | 63.4856 | 54.1135 | 16.6 | 12 | 0 | 4 | 86 | 36 |
| baseline | 12.9704 | 16.0436 | 63.294 | 51.6405 | 13.6 | 30 | 0 | 4 | 68 | 34 |

## Delta Notes

- MAE delta (left - right): -2.8
- RMSE delta (left - right): -2.5577
- Avg battery delta (left - right): 2.473
- Min battery delta (left - right): 3
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 18
- Normal-period MAE delta (left - right): -3.4789
- Post-action MAE delta (left - right): -1.5588
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 12

## Action Counts

- Left: {"IGNORE":180,"RESIZE":12,"MIGRATE":8}
- Right: {"IGNORE":172,"RESIZE":25,"MIGRATE":3}
