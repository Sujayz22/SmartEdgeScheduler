# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50069-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50069-baseline` (baseline)
- Shared seed: `50069`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.2351 | 9.0127 | 61.306 | 84.014 | 68.1 | 0 | 0 | 1 | 99.5 | 4 |
| baseline | 8.5922 | 10.4154 | 57.4076 | 72.331 | 45.4 | 0 | 0 | 6 | 97 | 17 |

## Delta Notes

- MAE delta (left - right): -1.3571
- RMSE delta (left - right): -1.4027
- Avg battery delta (left - right): 11.683
- Min battery delta (left - right): 22.7
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -1.0783
- Post-action MAE delta (left - right): 0.1514
- Intervention cost delta (left - right): -13
- Disruption cost delta (left - right): -13

## Action Counts

- Left: {"IGNORE":196,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
