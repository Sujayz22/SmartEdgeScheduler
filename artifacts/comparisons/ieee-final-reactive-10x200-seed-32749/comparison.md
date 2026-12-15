# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-32749-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-32749-baseline` (baseline)
- Shared seed: `32749`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.4754 | 9.0856 | 61.1876 | 79.4935 | 64.7 | 0 | 0 | 3 | 98.5 | 6 |
| baseline | 8.0057 | 10.1656 | 57.5976 | 70.005 | 43.1 | 0 | 0 | 9 | 95.5 | 18 |

## Delta Notes

- MAE delta (left - right): -0.5303
- RMSE delta (left - right): -1.08
- Avg battery delta (left - right): 9.4885
- Min battery delta (left - right): 21.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.7268
- Post-action MAE delta (left - right): 1.7313
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
