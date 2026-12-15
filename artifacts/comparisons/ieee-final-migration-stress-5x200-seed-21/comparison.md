# Variant Comparison

- Left run: `ieee-final-migration-stress-5x200-seed-21-main` (main)
- Right run: `ieee-final-migration-stress-5x200-seed-21-baseline` (baseline)
- Shared seed: `21`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.7346 | 12.723 | 62.754 | 54.737 | 15.5 | 12 | 0 | 4 | 86 | 38 |
| baseline | 12.9519 | 16.2254 | 62.7198 | 51.823 | 16.4 | 28 | 0 | 6 | 69 | 33 |

## Delta Notes

- MAE delta (left - right): -3.2173
- RMSE delta (left - right): -3.5024
- Avg battery delta (left - right): 2.914
- Min battery delta (left - right): -0.9
- Battery critical ticks delta (left - right): -16
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 17
- Normal-period MAE delta (left - right): -4.0988
- Post-action MAE delta (left - right): -1.1325
- Intervention cost delta (left - right): 5
- Disruption cost delta (left - right): 19

## Action Counts

- Left: {"IGNORE":182,"RESIZE":8,"MIGRATE":10}
- Right: {"IGNORE":173,"RESIZE":24,"MIGRATE":3}
