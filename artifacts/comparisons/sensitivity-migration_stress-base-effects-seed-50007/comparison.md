# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50007-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.3564 | 12.336 | 63.4882 | 58.6055 | 19.7 | 3 | 0 | 1 | 96.5 | 35 |
| baseline | 12.6499 | 16.3028 | 62.4264 | 51.305 | 13.5 | 30 | 0 | 4 | 68 | 35 |

## Delta Notes

- MAE delta (left - right): -3.2935
- RMSE delta (left - right): -3.9668
- Avg battery delta (left - right): 7.3005
- Min battery delta (left - right): 6.2
- Battery critical ticks delta (left - right): -27
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 28.5
- Normal-period MAE delta (left - right): -4.4046
- Post-action MAE delta (left - right): -0.5534
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 12

## Action Counts

- Left: {"IGNORE":185,"RESIZE":5,"MIGRATE":10}
- Right: {"IGNORE":173,"RESIZE":23,"MIGRATE":4}
