# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50023-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5894 | 12.7979 | 65.1679 | 48.3335 | 4.3 | 48 | 0 | 1 | 51.5 | 28 |
| baseline | 13.2463 | 16.1582 | 64.7247 | 43.643 | 0.1 | 66 | 0 | 6 | 31 | 27 |

## Delta Notes

- MAE delta (left - right): -3.6569
- RMSE delta (left - right): -3.3603
- Avg battery delta (left - right): 4.6905
- Min battery delta (left - right): 4.2
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 20.5
- Normal-period MAE delta (left - right): -4.1563
- Post-action MAE delta (left - right): -0.8995
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 11

## Action Counts

- Left: {"IGNORE":186,"RESIZE":7,"MIGRATE":7}
- Right: {"IGNORE":177,"RESIZE":21,"MIGRATE":2}
