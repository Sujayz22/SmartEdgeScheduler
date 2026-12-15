# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50007-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50007-baseline` (baseline)
- Shared seed: `50007`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4835 | 12.4023 | 65.312 | 47.521 | 6.4 | 49 | 0 | 1 | 50.5 | 26 |
| baseline | 13.6945 | 17.2893 | 64.3702 | 41.8405 | 1.1 | 68 | 0 | 3 | 30.5 | 27 |

## Delta Notes

- MAE delta (left - right): -4.211
- RMSE delta (left - right): -4.887
- Avg battery delta (left - right): 5.6805
- Min battery delta (left - right): 5.3
- Battery critical ticks delta (left - right): -19
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 20
- Normal-period MAE delta (left - right): -5.6939
- Post-action MAE delta (left - right): -0.1179
- Intervention cost delta (left - right): -1
- Disruption cost delta (left - right): 7

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":179,"RESIZE":18,"MIGRATE":3}
