# Variant Comparison

- Left run: `ieee-final-migration-stress-5x200-seed-1337-main` (main)
- Right run: `ieee-final-migration-stress-5x200-seed-1337-baseline` (baseline)
- Shared seed: `1337`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.8359 | 12.933 | 63.9236 | 57.2575 | 18.4 | 12 | 0 | 1 | 87.5 | 36 |
| baseline | 13.7784 | 16.6681 | 63.4431 | 51.724 | 15.1 | 34 | 0 | 6 | 63 | 33 |

## Delta Notes

- MAE delta (left - right): -3.9425
- RMSE delta (left - right): -3.7351
- Avg battery delta (left - right): 5.5335
- Min battery delta (left - right): 3.3
- Battery critical ticks delta (left - right): -22
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 24.5
- Normal-period MAE delta (left - right): -5.3319
- Post-action MAE delta (left - right): -0.5461
- Intervention cost delta (left - right): 3
- Disruption cost delta (left - right): 19

## Action Counts

- Left: {"IGNORE":184,"RESIZE":6,"MIGRATE":10}
- Right: {"IGNORE":171,"RESIZE":27,"MIGRATE":2}
