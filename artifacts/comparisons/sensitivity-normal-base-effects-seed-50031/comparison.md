# Variant Comparison

- Left run: `sensitivity-normal-base-effects-seed-50031-main` (main)
- Right run: `sensitivity-normal-base-effects-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 5.8914 | 7.4771 | 60.9633 | 82.8625 | 68.2 | 0 | 0 | 1 | 99.5 | 4 |
| baseline | 7.3167 | 9.1879 | 57.9633 | 75.6385 | 50 | 0 | 0 | 3 | 98.5 | 14 |

## Delta Notes

- MAE delta (left - right): -1.4253
- RMSE delta (left - right): -1.7108
- Avg battery delta (left - right): 7.224
- Min battery delta (left - right): 18.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 1
- Normal-period MAE delta (left - right): -1.2008
- Post-action MAE delta (left - right): -1.1116
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":196,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":186,"RESIZE":14,"MIGRATE":0}
