# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50053-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50053-baseline` (baseline)
- Shared seed: `50053`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.6761 | 8.4021 | 61.6415 | 83.8375 | 69.3 | 0 | 0 | 0 | 100 | 3 |
| baseline | 8.0467 | 10.3121 | 57.4415 | 72.854 | 45.4 | 0 | 0 | 6 | 97 | 17 |

## Delta Notes

- MAE delta (left - right): -1.3706
- RMSE delta (left - right): -1.91
- Avg battery delta (left - right): 10.9835
- Min battery delta (left - right): 23.9
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -1.0536
- Post-action MAE delta (left - right): -0.933
- Intervention cost delta (left - right): -14
- Disruption cost delta (left - right): -14

## Action Counts

- Left: {"IGNORE":197,"RESIZE":3,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
