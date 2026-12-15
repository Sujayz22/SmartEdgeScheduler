# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50041-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50041-baseline` (baseline)
- Shared seed: `50041`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.389 | 8.1552 | 61.2974 | 84.312 | 69.8 | 0 | 0 | 1 | 99.5 | 3 |
| baseline | 8.7304 | 10.689 | 56.8043 | 69.881 | 44.3 | 0 | 0 | 6 | 97 | 18 |

## Delta Notes

- MAE delta (left - right): -2.3414
- RMSE delta (left - right): -2.5338
- Avg battery delta (left - right): 14.431
- Min battery delta (left - right): 25.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -2.1356
- Post-action MAE delta (left - right): -2.4952
- Intervention cost delta (left - right): -15
- Disruption cost delta (left - right): -15

## Action Counts

- Left: {"IGNORE":197,"RESIZE":3,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
