# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50003-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3598 | 13.1164 | 66.2185 | 45.1265 | 4.3 | 55 | 0 | 2 | 44 | 26 |
| baseline | 13.9452 | 17.7397 | 65.8259 | 41.4445 | 0 | 72 | 0 | 5 | 15.5 | 28 |

## Delta Notes

- MAE delta (left - right): -3.5854
- RMSE delta (left - right): -4.6233
- Avg battery delta (left - right): 3.682
- Min battery delta (left - right): 4.3
- Battery critical ticks delta (left - right): -17
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 28.5
- Normal-period MAE delta (left - right): -4.5988
- Post-action MAE delta (left - right): -0.8693
- Intervention cost delta (left - right): -2
- Disruption cost delta (left - right): 0

## Action Counts

- Left: {"IGNORE":186,"RESIZE":8,"MIGRATE":6}
- Right: {"IGNORE":182,"RESIZE":13,"MIGRATE":5}
