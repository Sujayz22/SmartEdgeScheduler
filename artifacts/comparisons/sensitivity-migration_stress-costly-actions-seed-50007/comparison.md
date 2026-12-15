# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50007-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4835 | 12.4023 | 65.312 | 46.0505 | 10 | 52 | 0 | 1 | 47.5 | 26 |
| baseline | 13.8378 | 17.3469 | 64.6582 | 37.6855 | 4.2 | 84 | 0 | 3 | 14.5 | 26 |

## Delta Notes

- MAE delta (left - right): -4.3543
- RMSE delta (left - right): -4.9446
- Avg battery delta (left - right): 8.365
- Min battery delta (left - right): 5.8
- Battery critical ticks delta (left - right): -32
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 33
- Normal-period MAE delta (left - right): -5.6202
- Post-action MAE delta (left - right): -0.5899
- Intervention cost delta (left - right): 0
- Disruption cost delta (left - right): 8

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":180,"RESIZE":17,"MIGRATE":3}
