# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50013-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5248 | 12.4578 | 65.3188 | 46.31 | 4.4 | 48 | 0 | 1 | 51.5 | 26 |
| baseline | 13.8334 | 17.3763 | 64.7437 | 40.617 | 0 | 66 | 0 | 4 | -3 | 29 |

## Delta Notes

- MAE delta (left - right): -4.3086
- RMSE delta (left - right): -4.9185
- Avg battery delta (left - right): 5.693
- Min battery delta (left - right): 4.4
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 54.5
- Normal-period MAE delta (left - right): -4.8647
- Post-action MAE delta (left - right): -2.9821
- Intervention cost delta (left - right): -3
- Disruption cost delta (left - right): -1

## Action Counts

- Left: {"IGNORE":186,"RESIZE":8,"MIGRATE":6}
- Right: {"IGNORE":181,"RESIZE":14,"MIGRATE":5}
