# Variant Comparison

- Left run: `sensitivity-normal-high-battery-drain-seed-50021-main` (main)
- Right run: `sensitivity-normal-high-battery-drain-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8788 | 9.7594 | 58.7559 | 66.2535 | 34.2 | 0 | 0 | 2 | 99 | 10 |
| baseline | 8.471 | 10.42 | 56.656 | 61.7925 | 23.7 | 0 | 0 | 5 | 97.5 | 17 |

## Delta Notes

- MAE delta (left - right): -0.5922
- RMSE delta (left - right): -0.6606
- Avg battery delta (left - right): 4.461
- Min battery delta (left - right): 10.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 1.5
- Normal-period MAE delta (left - right): -0.74
- Post-action MAE delta (left - right): 0.1014
- Intervention cost delta (left - right): -7
- Disruption cost delta (left - right): -7

## Action Counts

- Left: {"IGNORE":190,"RESIZE":10,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
