# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-42-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-42-baseline` (baseline)
- Shared seed: `42`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.981 | 8.6042 | 60.0715 | 76.2565 | 60.3 | 0 | 0 | 5 | 97.5 | 8 |
| baseline | 8.0091 | 10.018 | 57.0785 | 71.3335 | 42.7 | 0 | 0 | 8 | 96 | 18 |

## Delta Notes

- MAE delta (left - right): -1.0281
- RMSE delta (left - right): -1.4138
- Avg battery delta (left - right): 4.923
- Min battery delta (left - right): 17.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 1.5
- Normal-period MAE delta (left - right): -1.2421
- Post-action MAE delta (left - right): -0.5389
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":192,"RESIZE":8,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
