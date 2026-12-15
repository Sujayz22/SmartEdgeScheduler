# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50031-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.277 | 12.2698 | 63.7504 | 57.3815 | 19.6 | 4 | 0 | 2 | 95 | 35 |
| baseline | 12.9275 | 17.0401 | 62.6962 | 52.3355 | 14.6 | 30 | 0 | 6 | 67 | 36 |

## Delta Notes

- MAE delta (left - right): -3.6505
- RMSE delta (left - right): -4.7703
- Avg battery delta (left - right): 5.046
- Min battery delta (left - right): 5
- Battery critical ticks delta (left - right): -26
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 28
- Normal-period MAE delta (left - right): -4.0644
- Post-action MAE delta (left - right): -2.6228
- Intervention cost delta (left - right): -1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":185,"RESIZE":5,"MIGRATE":10}
- Right: {"IGNORE":176,"RESIZE":18,"MIGRATE":6}
