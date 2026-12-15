# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50001-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.605 | 12.0532 | 69.7225 | 36.136 | 5.9 | 98 | 1 | 2 | -0.5 | 39 |
| baseline | 14.791 | 17.9736 | 69.1725 | 37.407 | 6.4 | 96 | 0 | 3 | 2.5 | 37 |

## Delta Notes

- MAE delta (left - right): -5.186
- RMSE delta (left - right): -5.9204
- Avg battery delta (left - right): -1.271
- Min battery delta (left - right): -0.5
- Battery critical ticks delta (left - right): 2
- Thermal violation ticks delta (left - right): 1
- False intervention delta (left - right): -1
- Safety score delta (left - right): -3
- Normal-period MAE delta (left - right): -6.2702
- Post-action MAE delta (left - right): -2.3917
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":181,"RESIZE":9,"MIGRATE":10}
- Right: {"IGNORE":175,"RESIZE":19,"MIGRATE":6}
