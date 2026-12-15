# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50021-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.3712 | 13.607 | 65.5773 | 40.874 | 7.8 | 82 | 0 | 4 | 16 | 26 |
| baseline | 13.8434 | 16.7759 | 65.6172 | 39.4495 | 7.5 | 84 | 0 | 4 | 14 | 24 |

## Delta Notes

- MAE delta (left - right): -3.4722
- RMSE delta (left - right): -3.1689
- Avg battery delta (left - right): 1.4245
- Min battery delta (left - right): 0.3
- Battery critical ticks delta (left - right): -2
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -4.7831
- Post-action MAE delta (left - right): -0.2137
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 8

## Action Counts

- Left: {"IGNORE":184,"RESIZE":11,"MIGRATE":5}
- Right: {"IGNORE":180,"RESIZE":18,"MIGRATE":2}
