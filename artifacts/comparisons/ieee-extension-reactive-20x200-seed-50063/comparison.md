# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50063-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50063-baseline` (baseline)
- Shared seed: `50063`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.1807 | 9.0092 | 59.3698 | 77.064 | 59.5 | 0 | 0 | 1 | 99.5 | 9 |
| baseline | 8.2417 | 10.0642 | 56.985 | 71.882 | 45.3 | 0 | 0 | 9 | 95.5 | 17 |

## Delta Notes

- MAE delta (left - right): -1.061
- RMSE delta (left - right): -1.055
- Avg battery delta (left - right): 5.182
- Min battery delta (left - right): 14.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -8
- Safety score delta (left - right): 4
- Normal-period MAE delta (left - right): -0.9163
- Post-action MAE delta (left - right): -1.1247
- Intervention cost delta (left - right): -8
- Disruption cost delta (left - right): -8

## Action Counts

- Left: {"IGNORE":191,"RESIZE":9,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
