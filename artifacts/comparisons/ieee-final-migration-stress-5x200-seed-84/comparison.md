# Variant Comparison

- Left run: `ieee-final-migration-stress-5x200-seed-84-main` (main)
- Right run: `ieee-final-migration-stress-5x200-seed-84-baseline` (baseline)
- Shared seed: `84`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5298 | 12.4263 | 63.8367 | 58.321 | 17.9 | 9 | 0 | 1 | 90.5 | 36 |
| baseline | 12.9914 | 16.4411 | 63.1369 | 52.6565 | 15.5 | 28 | 0 | 5 | 69.5 | 34 |

## Delta Notes

- MAE delta (left - right): -3.4616
- RMSE delta (left - right): -4.0148
- Avg battery delta (left - right): 5.6645
- Min battery delta (left - right): 2.4
- Battery critical ticks delta (left - right): -19
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 21
- Normal-period MAE delta (left - right): -3.464
- Post-action MAE delta (left - right): -2.8834
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 14

## Action Counts

- Left: {"IGNORE":184,"RESIZE":6,"MIGRATE":10}
- Right: {"IGNORE":174,"RESIZE":22,"MIGRATE":4}
