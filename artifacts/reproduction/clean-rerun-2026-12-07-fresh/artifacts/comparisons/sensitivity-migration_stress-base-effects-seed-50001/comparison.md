# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50001-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3918 | 13.3029 | 62.9219 | 53.5665 | 15.5 | 12 | 0 | 2 | 87 | 36 |
| baseline | 14.4899 | 16.9945 | 62.4348 | 50.276 | 13.8 | 32 | 0 | 6 | 65 | 33 |

## Delta Notes

- MAE delta (left - right): -4.0981
- RMSE delta (left - right): -3.6916
- Avg battery delta (left - right): 3.2905
- Min battery delta (left - right): 1.7
- Battery critical ticks delta (left - right): -20
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 22
- Normal-period MAE delta (left - right): -4.2536
- Post-action MAE delta (left - right): -3.1129
- Intervention cost delta (left - right): 3
- Disruption cost delta (left - right): 17

## Action Counts

- Left: {"IGNORE":178,"RESIZE":15,"MIGRATE":7}
- Right: {"IGNORE":167,"RESIZE":33,"MIGRATE":0}
