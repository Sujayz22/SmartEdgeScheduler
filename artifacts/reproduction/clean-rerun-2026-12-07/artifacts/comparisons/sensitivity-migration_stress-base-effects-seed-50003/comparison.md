# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50003-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.1857 | 13.0121 | 64.4821 | 56.3545 | 18.4 | 12 | 0 | 2 | 87 | 34 |
| baseline | 12.9852 | 16.7191 | 64.062 | 51.1295 | 13.9 | 31 | 0 | 7 | 65.5 | 35 |

## Delta Notes

- MAE delta (left - right): -2.7995
- RMSE delta (left - right): -3.707
- Avg battery delta (left - right): 5.225
- Min battery delta (left - right): 4.5
- Battery critical ticks delta (left - right): -19
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 21.5
- Normal-period MAE delta (left - right): -3.3109
- Post-action MAE delta (left - right): -1.731
- Intervention cost delta (left - right): -1
- Disruption cost delta (left - right): 5

## Action Counts

- Left: {"IGNORE":182,"RESIZE":10,"MIGRATE":8}
- Right: {"IGNORE":175,"RESIZE":20,"MIGRATE":5}
