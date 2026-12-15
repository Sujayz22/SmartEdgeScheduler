# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50011-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.669 | 11.9543 | 69.755 | 41.7265 | 7 | 66 | 0 | 2 | 33 | 38 |
| baseline | 15.0287 | 17.8299 | 69.1306 | 37.9055 | 5.5 | 88 | 0 | 4 | 10 | 37 |

## Delta Notes

- MAE delta (left - right): -5.3597
- RMSE delta (left - right): -5.8756
- Avg battery delta (left - right): 3.821
- Min battery delta (left - right): 1.5
- Battery critical ticks delta (left - right): -22
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 23
- Normal-period MAE delta (left - right): -7.3008
- Post-action MAE delta (left - right): -0.9116
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 9

## Action Counts

- Left: {"IGNORE":182,"RESIZE":8,"MIGRATE":10}
- Right: {"IGNORE":175,"RESIZE":19,"MIGRATE":6}
