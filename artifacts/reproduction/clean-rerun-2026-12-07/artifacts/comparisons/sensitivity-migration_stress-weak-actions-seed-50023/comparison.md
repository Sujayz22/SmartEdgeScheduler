# Variant Comparison

- Left run: `sensitivity-migration_stress-weak-actions-seed-50023-main` (main)
- Right run: `sensitivity-migration_stress-weak-actions-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.0366 | 12.5752 | 69.5713 | 41.9535 | 5.8 | 66 | 0 | 1 | 33.5 | 39 |
| baseline | 13.9785 | 16.7913 | 69.0298 | 38.293 | 3.7 | 83 | 0 | 5 | 14.5 | 38 |

## Delta Notes

- MAE delta (left - right): -3.9419
- RMSE delta (left - right): -4.2161
- Avg battery delta (left - right): 3.6605
- Min battery delta (left - right): 2.1
- Battery critical ticks delta (left - right): -17
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 19
- Normal-period MAE delta (left - right): -5.2139
- Post-action MAE delta (left - right): 0.1818
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 9

## Action Counts

- Left: {"IGNORE":183,"RESIZE":6,"MIGRATE":11}
- Right: {"IGNORE":176,"RESIZE":17,"MIGRATE":7}
