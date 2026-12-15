# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50027-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3273 | 13.744 | 62.6924 | 58.3205 | 20.2 | 0 | 0 | 1 | 99.5 | 35 |
| baseline | 13.5189 | 17.336 | 61.7538 | 53.786 | 15.9 | 30 | 0 | 1 | 69.5 | 35 |

## Delta Notes

- MAE delta (left - right): -3.1916
- RMSE delta (left - right): -3.592
- Avg battery delta (left - right): 4.5345
- Min battery delta (left - right): 4.3
- Battery critical ticks delta (left - right): -30
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 30
- Normal-period MAE delta (left - right): -3.9635
- Post-action MAE delta (left - right): -1.6882
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":183,"RESIZE":8,"MIGRATE":9}
- Right: {"IGNORE":173,"RESIZE":23,"MIGRATE":4}
