# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50013-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.3501 | 9.1888 | 62.1089 | 76.1665 | 61.5 | 0 | 0 | 6 | 98.5 | 14 |
| baseline | 8.3144 | 10.3431 | 60.9218 | 66.6825 | 30.2 | 0 | 0 | 8 | 98 | 46 |

## Delta Notes

- MAE delta (left - right): -0.9643
- RMSE delta (left - right): -1.1543
- Avg battery delta (left - right): 9.484
- Min battery delta (left - right): 31.3
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 0.5
- Normal-period MAE delta (left - right): -0.3612
- Post-action MAE delta (left - right): -2.7481
- Intervention cost delta (left - right): -32
- Disruption cost delta (left - right): -32

## Action Counts

- Left: {"IGNORE":386,"RESIZE":14,"MIGRATE":0}
- Right: {"IGNORE":354,"RESIZE":46,"MIGRATE":0}
