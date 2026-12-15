# Variant Comparison

- Left run: `sensitivity-normal-costly-actions-seed-50023-main` (main)
- Right run: `sensitivity-normal-costly-actions-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8154 | 9.8205 | 59.9542 | 79.5485 | 63 | 0 | 0 | 3 | 98.5 | 5 |
| baseline | 9.5199 | 11.7233 | 56.3697 | 64.9675 | 31.4 | 0 | 0 | 11 | 94.5 | 17 |

## Delta Notes

- MAE delta (left - right): -1.7045
- RMSE delta (left - right): -1.9028
- Avg battery delta (left - right): 14.581
- Min battery delta (left - right): 31.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -8
- Safety score delta (left - right): 4
- Normal-period MAE delta (left - right): -1.2184
- Post-action MAE delta (left - right): 0.344
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":195,"RESIZE":5,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
