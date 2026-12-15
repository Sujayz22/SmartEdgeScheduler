# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50001-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3885 | 13.2095 | 64.7709 | 42.831 | 2.7 | 66 | 0 | 2 | 33 | 27 |
| baseline | 15.187 | 17.8377 | 64.0671 | 40.502 | 0 | 70 | 0 | 4 | 3 | 27 |

## Delta Notes

- MAE delta (left - right): -4.7985
- RMSE delta (left - right): -4.6282
- Avg battery delta (left - right): 2.329
- Min battery delta (left - right): 2.7
- Battery critical ticks delta (left - right): -4
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 30
- Normal-period MAE delta (left - right): -5.9358
- Post-action MAE delta (left - right): -2.18
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 8

## Action Counts

- Left: {"IGNORE":181,"RESIZE":15,"MIGRATE":4}
- Right: {"IGNORE":173,"RESIZE":27,"MIGRATE":0}
