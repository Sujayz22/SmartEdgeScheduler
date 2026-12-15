# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50047-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50047-baseline` (baseline)
- Shared seed: `50047`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.7334 | 8.3061 | 62.6279 | 86.01 | 72.9 | 0 | 0 | 1 | 99.5 | 1 |
| baseline | 7.8194 | 9.7247 | 58.4279 | 75.1725 | 48.4 | 0 | 0 | 5 | 97.5 | 15 |

## Delta Notes

- MAE delta (left - right): -1.086
- RMSE delta (left - right): -1.4186
- Avg battery delta (left - right): 10.8375
- Min battery delta (left - right): 24.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -0.8853
- Post-action MAE delta (left - right): 2.9415
- Intervention cost delta (left - right): -14
- Disruption cost delta (left - right): -14

## Action Counts

- Left: {"IGNORE":199,"RESIZE":1,"MIGRATE":0}
- Right: {"IGNORE":185,"RESIZE":15,"MIGRATE":0}
