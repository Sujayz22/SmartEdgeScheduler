# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50027-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6867 | 9.6894 | 61.4957 | 77.0965 | 61.7 | 0 | 0 | 1 | 99.5 | 7 |
| baseline | 8.3137 | 10.3791 | 60.1506 | 62.9755 | 25.9 | 0 | 0 | 8 | 96 | 25 |

## Delta Notes

- MAE delta (left - right): -0.627
- RMSE delta (left - right): -0.6897
- Avg battery delta (left - right): 14.121
- Min battery delta (left - right): 35.8
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -7
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -0.6313
- Post-action MAE delta (left - right): -0.5483
- Intervention cost delta (left - right): -18
- Disruption cost delta (left - right): -18

## Action Counts

- Left: {"IGNORE":193,"RESIZE":7,"MIGRATE":0}
- Right: {"IGNORE":175,"RESIZE":25,"MIGRATE":0}
