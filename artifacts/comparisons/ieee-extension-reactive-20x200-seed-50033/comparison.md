# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50033-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50033-baseline` (baseline)
- Shared seed: `50033`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.007 | 8.6911 | 61.6006 | 82.464 | 66 | 0 | 0 | 2 | 99 | 5 |
| baseline | 7.7128 | 9.5198 | 57.7013 | 70.5365 | 42.1 | 0 | 0 | 9 | 95.5 | 18 |

## Delta Notes

- MAE delta (left - right): -0.7058
- RMSE delta (left - right): -0.8287
- Avg battery delta (left - right): 11.9275
- Min battery delta (left - right): 23.9
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -7
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -0.8246
- Post-action MAE delta (left - right): 1.7981
- Intervention cost delta (left - right): -13
- Disruption cost delta (left - right): -13

## Action Counts

- Left: {"IGNORE":195,"RESIZE":5,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
