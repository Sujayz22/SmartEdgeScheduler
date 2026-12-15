# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50017-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.613 | 12.6659 | 63.2538 | 60.8825 | 25.1 | 0 | 0 | 0 | 100 | 32 |
| baseline | 13.2233 | 16.6638 | 62.5288 | 53.9435 | 16.2 | 26 | 0 | 6 | 71 | 34 |

## Delta Notes

- MAE delta (left - right): -3.6103
- RMSE delta (left - right): -3.9979
- Avg battery delta (left - right): 6.939
- Min battery delta (left - right): 8.9
- Battery critical ticks delta (left - right): -26
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 29
- Normal-period MAE delta (left - right): -3.4029
- Post-action MAE delta (left - right): -3.5511
- Intervention cost delta (left - right): -2
- Disruption cost delta (left - right): 6

## Action Counts

- Left: {"IGNORE":186,"RESIZE":5,"MIGRATE":9}
- Right: {"IGNORE":176,"RESIZE":19,"MIGRATE":5}
