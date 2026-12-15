# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50031-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.4017 | 12.2432 | 65.5907 | 46.263 | 6.4 | 49 | 0 | 2 | 50 | 26 |
| baseline | 13.4663 | 17.3875 | 64.3447 | 42.1225 | 0.3 | 66 | 0 | 5 | 31.5 | 29 |

## Delta Notes

- MAE delta (left - right): -4.0646
- RMSE delta (left - right): -5.1443
- Avg battery delta (left - right): 4.1405
- Min battery delta (left - right): 6.1
- Battery critical ticks delta (left - right): -17
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 18.5
- Normal-period MAE delta (left - right): -4.9168
- Post-action MAE delta (left - right): -1.4473
- Intervention cost delta (left - right): -3
- Disruption cost delta (left - right): 1

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":181,"RESIZE":14,"MIGRATE":5}
