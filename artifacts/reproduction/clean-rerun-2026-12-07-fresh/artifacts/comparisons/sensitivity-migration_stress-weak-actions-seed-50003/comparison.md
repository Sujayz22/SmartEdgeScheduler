# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50003-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.1161 | 12.7163 | 70.657 | 35.995 | 5.2 | 98 | 1 | 2 | -0.5 | 39 |
| baseline | 14.9377 | 17.5807 | 70.0989 | 36.7145 | 5.2 | 98 | 0 | 5 | -0.5 | 37 |

## Delta Notes

- MAE delta (left - right): -4.8216
- RMSE delta (left - right): -4.8644
- Avg battery delta (left - right): -0.7195
- Min battery delta (left - right): 0
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 1
- False intervention delta (left - right): -3
- Safety score delta (left - right): 0
- Normal-period MAE delta (left - right): -6.3112
- Post-action MAE delta (left - right): -1.1734
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":181,"RESIZE":9,"MIGRATE":10}
- Right: {"IGNORE":175,"RESIZE":19,"MIGRATE":6}
