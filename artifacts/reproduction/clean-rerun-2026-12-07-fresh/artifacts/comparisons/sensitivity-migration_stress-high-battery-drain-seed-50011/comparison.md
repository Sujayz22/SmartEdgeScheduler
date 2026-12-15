# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50011-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.971 | 12.5654 | 65.2011 | 46.418 | 5.6 | 51 | 0 | 2 | 48 | 27 |
| baseline | 13.8897 | 17.1531 | 64.3717 | 42.1755 | 0.1 | 66 | 0 | 4 | 32 | 28 |

## Delta Notes

- MAE delta (left - right): -3.9187
- RMSE delta (left - right): -4.5877
- Avg battery delta (left - right): 4.2425
- Min battery delta (left - right): 5.5
- Battery critical ticks delta (left - right): -15
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 16
- Normal-period MAE delta (left - right): -5.0723
- Post-action MAE delta (left - right): -0.471
- Intervention cost delta (left - right): -1
- Disruption cost delta (left - right): 5

## Action Counts

- Left: {"IGNORE":187,"RESIZE":6,"MIGRATE":7}
- Right: {"IGNORE":180,"RESIZE":16,"MIGRATE":4}
