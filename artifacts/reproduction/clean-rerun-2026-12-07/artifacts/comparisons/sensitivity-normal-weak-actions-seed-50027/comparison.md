# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50027-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6867 | 9.6894 | 61.4957 | 77.0965 | 61.7 | 0 | 0 | 2 | 99.5 | 14 |
| baseline | 8.3138 | 10.3791 | 60.1505 | 62.9755 | 25.9 | 0 | 0 | 16 | 96 | 50 |

## Delta Notes

- MAE delta (left - right): -0.6271
- RMSE delta (left - right): -0.6897
- Avg battery delta (left - right): 14.121
- Min battery delta (left - right): 35.8
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -14
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -0.6313
- Post-action MAE delta (left - right): -0.5483
- Intervention cost delta (left - right): -36
- Disruption cost delta (left - right): -36

## Action Counts

- Left: {"IGNORE":386,"RESIZE":14,"MIGRATE":0}
- Right: {"IGNORE":350,"RESIZE":50,"MIGRATE":0}
