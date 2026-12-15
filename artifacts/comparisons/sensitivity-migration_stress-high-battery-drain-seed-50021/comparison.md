# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50021-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.4758 | 13.7482 | 64.9596 | 43.1375 | 1.1 | 66 | 0 | 4 | 32 | 29 |
| baseline | 13.7223 | 16.5604 | 65.0931 | 41.9075 | 0.6 | 68 | 0 | 4 | 30 | 26 |

## Delta Notes

- MAE delta (left - right): -3.2465
- RMSE delta (left - right): -2.8122
- Avg battery delta (left - right): 1.23
- Min battery delta (left - right): 0.5
- Battery critical ticks delta (left - right): -2
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 0
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -4.5586
- Post-action MAE delta (left - right): -0.3792
- Intervention cost delta (left - right): 3
- Disruption cost delta (left - right): 11

## Action Counts

- Left: {"IGNORE":183,"RESIZE":11,"MIGRATE":6}
- Right: {"IGNORE":178,"RESIZE":20,"MIGRATE":2}
