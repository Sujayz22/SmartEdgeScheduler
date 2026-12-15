# Variant Comparison

- Left run: `sensitivity-normal-high-battery-drain-seed-50013-main` (main)
- Right run: `sensitivity-normal-high-battery-drain-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8848 | 9.6088 | 61.1437 | 68.558 | 41.7 | 0 | 0 | 2 | 99 | 5 |
| baseline | 8.7945 | 10.8591 | 57.5607 | 60.978 | 22.4 | 0 | 0 | 3 | 98.5 | 17 |

## Delta Notes

- MAE delta (left - right): -0.9097
- RMSE delta (left - right): -1.2503
- Avg battery delta (left - right): 7.58
- Min battery delta (left - right): 19.3
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -1
- Safety score delta (left - right): 0.5
- Normal-period MAE delta (left - right): -0.6248
- Post-action MAE delta (left - right): -1.3461
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":195,"RESIZE":5,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
