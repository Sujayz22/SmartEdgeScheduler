# Variant Comparison

- Left run: `ieee-final-migration-stress-5x200-seed-7-main` (main)
- Right run: `ieee-final-migration-stress-5x200-seed-7-baseline` (baseline)
- Shared seed: `7`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5222 | 11.9884 | 64.2252 | 55.987 | 16.9 | 12 | 0 | 3 | 86.5 | 34 |
| baseline | 13.1585 | 16.3566 | 63.2962 | 52.911 | 15.2 | 30 | 0 | 6 | 67 | 34 |

## Delta Notes

- MAE delta (left - right): -3.6363
- RMSE delta (left - right): -4.3682
- Avg battery delta (left - right): 3.076
- Min battery delta (left - right): 1.7
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 19.5
- Normal-period MAE delta (left - right): -3.5396
- Post-action MAE delta (left - right): -3.6811
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 6

## Action Counts

- Left: {"IGNORE":180,"RESIZE":13,"MIGRATE":7}
- Right: {"IGNORE":174,"RESIZE":22,"MIGRATE":4}
