# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50011-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.044 | 12.5961 | 63.3672 | 57.3045 | 18.1 | 12 | 0 | 2 | 87 | 36 |
| baseline | 13.7372 | 17.158 | 62.4917 | 51.827 | 12.2 | 30 | 0 | 5 | 67.5 | 36 |

## Delta Notes

- MAE delta (left - right): -3.6932
- RMSE delta (left - right): -4.5619
- Avg battery delta (left - right): 5.4775
- Min battery delta (left - right): 5.9
- Battery critical ticks delta (left - right): -18
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 19.5
- Normal-period MAE delta (left - right): -4.5996
- Post-action MAE delta (left - right): -1.5534
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":184,"RESIZE":6,"MIGRATE":10}
- Right: {"IGNORE":174,"RESIZE":21,"MIGRATE":5}
