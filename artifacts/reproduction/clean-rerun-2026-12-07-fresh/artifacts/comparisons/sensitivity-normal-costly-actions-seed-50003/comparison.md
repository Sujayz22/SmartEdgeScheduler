# Variant Comparison

- Left run: `sensitivity-normal-costly-actions-seed-50003-main` (main)
- Right run: `sensitivity-normal-costly-actions-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.1198 | 9.2287 | 60.5878 | 73.609 | 55.1 | 0 | 0 | 3 | 98.5 | 8 |
| baseline | 8.0976 | 10.4643 | 57.5962 | 60.5235 | 26.9 | 0 | 0 | 2 | 99 | 18 |

## Delta Notes

- MAE delta (left - right): -0.9778
- RMSE delta (left - right): -1.2356
- Avg battery delta (left - right): 13.0855
- Min battery delta (left - right): 28.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 1
- Safety score delta (left - right): -0.5
- Normal-period MAE delta (left - right): -0.9135
- Post-action MAE delta (left - right): -0.0945
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":194,"RESIZE":5,"MIGRATE":1}
- Right: {"IGNORE":184,"RESIZE":15,"MIGRATE":1}
