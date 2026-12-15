# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50023-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.5943 | 9.3537 | 61.0043 | 80 | 63.9 | 0 | 0 | 8 | 98 | 12 |
| baseline | 8.7327 | 10.6296 | 59.7296 | 67.029 | 30.7 | 0 | 0 | 26 | 93.5 | 46 |

## Delta Notes

- MAE delta (left - right): -1.1384
- RMSE delta (left - right): -1.2759
- Avg battery delta (left - right): 12.971
- Min battery delta (left - right): 33.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -18
- Safety score delta (left - right): 4.5
- Normal-period MAE delta (left - right): -1.2326
- Post-action MAE delta (left - right): 0.6944
- Intervention cost delta (left - right): -34
- Disruption cost delta (left - right): -34

## Action Counts

- Left: {"IGNORE":388,"RESIZE":12,"MIGRATE":0}
- Right: {"IGNORE":354,"RESIZE":46,"MIGRATE":0}
