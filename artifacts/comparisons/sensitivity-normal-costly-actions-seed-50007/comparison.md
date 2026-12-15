# Variant Comparison

- Left run: `sensitivity-normal-costly-actions-seed-50007-main` (main)
- Right run: `sensitivity-normal-costly-actions-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.3674 | 8.1978 | 60.7934 | 78.578 | 57.4 | 0 | 0 | 0 | 100 | 7 |
| baseline | 7.3827 | 9.1313 | 58.1184 | 64.8775 | 32.7 | 0 | 0 | 6 | 97 | 15 |

## Delta Notes

- MAE delta (left - right): -1.0153
- RMSE delta (left - right): -0.9335
- Avg battery delta (left - right): 13.7005
- Min battery delta (left - right): 24.7
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -1.0049
- Post-action MAE delta (left - right): 0.2684
- Intervention cost delta (left - right): -8
- Disruption cost delta (left - right): -6

## Action Counts

- Left: {"IGNORE":195,"RESIZE":4,"MIGRATE":1}
- Right: {"IGNORE":185,"RESIZE":15,"MIGRATE":0}
