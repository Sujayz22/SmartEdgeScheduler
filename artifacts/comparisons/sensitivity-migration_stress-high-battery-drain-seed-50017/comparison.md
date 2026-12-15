# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50017-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.7551 | 12.7597 | 64.4467 | 48.9875 | 8.2 | 46 | 0 | 0 | 54 | 26 |
| baseline | 13.8256 | 17.4542 | 63.7091 | 43.7515 | 2.2 | 66 | 0 | 5 | 31.5 | 28 |

## Delta Notes

- MAE delta (left - right): -4.0705
- RMSE delta (left - right): -4.6945
- Avg battery delta (left - right): 5.236
- Min battery delta (left - right): 6
- Battery critical ticks delta (left - right): -20
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 22.5
- Normal-period MAE delta (left - right): -4.5251
- Post-action MAE delta (left - right): -2.423
- Intervention cost delta (left - right): -2
- Disruption cost delta (left - right): 2

## Action Counts

- Left: {"IGNORE":188,"RESIZE":5,"MIGRATE":7}
- Right: {"IGNORE":182,"RESIZE":13,"MIGRATE":5}
