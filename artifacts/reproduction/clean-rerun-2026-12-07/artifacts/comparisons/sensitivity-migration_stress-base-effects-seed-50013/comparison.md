# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50013-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50013-baseline` (baseline)
- Shared seed: `50013`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.5734 | 12.6183 | 64.1041 | 58.327 | 21.7 | 0 | 0 | 1 | 99.5 | 32 |
| baseline | 13.0521 | 16.6492 | 63.4939 | 51.4735 | 15.5 | 29 | 0 | 5 | 68.5 | 34 |

## Delta Notes

- MAE delta (left - right): -3.4787
- RMSE delta (left - right): -4.0309
- Avg battery delta (left - right): 6.8535
- Min battery delta (left - right): 6.2
- Battery critical ticks delta (left - right): -29
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 31
- Normal-period MAE delta (left - right): -3.7493
- Post-action MAE delta (left - right): -2.903
- Intervention cost delta (left - right): -2
- Disruption cost delta (left - right): 4

## Action Counts

- Left: {"IGNORE":184,"RESIZE":8,"MIGRATE":8}
- Right: {"IGNORE":176,"RESIZE":19,"MIGRATE":5}
