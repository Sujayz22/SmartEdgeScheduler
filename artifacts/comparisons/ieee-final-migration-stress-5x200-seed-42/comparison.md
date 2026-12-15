# Variant Comparison

- Left run: `ieee-final-migration-stress-5x200-seed-42-main` (main)
- Right run: `ieee-final-migration-stress-5x200-seed-42-baseline` (baseline)
- Shared seed: `42`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.1246 | 13.0175 | 62.1984 | 53.3345 | 14.4 | 12 | 0 | 4 | 86 | 38 |
| baseline | 13.3963 | 17.2879 | 61.6681 | 52.0665 | 13.7 | 30 | 0 | 4 | 68 | 36 |

## Delta Notes

- MAE delta (left - right): -3.2717
- RMSE delta (left - right): -4.2704
- Avg battery delta (left - right): 1.268
- Min battery delta (left - right): 0.7
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 18
- Normal-period MAE delta (left - right): -4.662
- Post-action MAE delta (left - right): -0.7701
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":180,"RESIZE":11,"MIGRATE":9}
- Right: {"IGNORE":174,"RESIZE":21,"MIGRATE":5}
