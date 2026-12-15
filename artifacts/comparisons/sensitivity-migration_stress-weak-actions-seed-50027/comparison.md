# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50027-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4892 | 12.0362 | 69.0169 | 36.7735 | 4.3 | 84 | 0 | 0 | 16 | 40 |
| baseline | 14.82 | 17.9247 | 68.528 | 39.5615 | 6.5 | 84 | 0 | 0 | 16 | 37 |

## Delta Notes

- MAE delta (left - right): -5.3308
- RMSE delta (left - right): -5.8885
- Avg battery delta (left - right): -2.788
- Min battery delta (left - right): -2.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 0
- Normal-period MAE delta (left - right): -6.5372
- Post-action MAE delta (left - right): -2.2659
- Intervention cost delta (left - right): 3
- Disruption cost delta (left - right): 11

## Action Counts

- Left: {"IGNORE":182,"RESIZE":7,"MIGRATE":11}
- Right: {"IGNORE":177,"RESIZE":16,"MIGRATE":7}
