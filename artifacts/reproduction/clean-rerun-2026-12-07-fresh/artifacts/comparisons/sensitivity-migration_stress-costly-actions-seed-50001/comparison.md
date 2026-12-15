# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50001-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.666 | 13.2661 | 65.0726 | 39.018 | 7.7 | 84 | 0 | 3 | 14.5 | 25 |
| baseline | 15.5597 | 18.0932 | 64.8171 | 37.706 | 6 | 87 | 0 | 4 | 11 | 24 |

## Delta Notes

- MAE delta (left - right): -4.8937
- RMSE delta (left - right): -4.8271
- Avg battery delta (left - right): 1.312
- Min battery delta (left - right): 1.7
- Battery critical ticks delta (left - right): -3
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -1
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -6.0334
- Post-action MAE delta (left - right): -2.2476
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":181,"RESIZE":16,"MIGRATE":3}
- Right: {"IGNORE":176,"RESIZE":24,"MIGRATE":0}
