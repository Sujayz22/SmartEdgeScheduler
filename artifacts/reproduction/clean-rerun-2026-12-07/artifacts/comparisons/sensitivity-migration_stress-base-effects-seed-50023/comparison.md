# Variant Comparison

- Left run: `sensitivity-migration_stress-base-effects-seed-50023-main` (main)
- Right run: `sensitivity-migration_stress-base-effects-seed-50023-baseline` (baseline)
- Shared seed: `50023`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 9.2961 | 12.6195 | 64.0288 | 59.9795 | 19.1 | 10 | 0 | 2 | 89 | 35 |
| baseline | 12.4235 | 15.325 | 63.3801 | 53.492 | 13.5 | 30 | 0 | 8 | 66 | 34 |

## Delta Notes

- MAE delta (left - right): -3.1274
- RMSE delta (left - right): -2.7055
- Avg battery delta (left - right): 6.4875
- Min battery delta (left - right): 5.6
- Battery critical ticks delta (left - right): -20
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 23
- Normal-period MAE delta (left - right): -2.9703
- Post-action MAE delta (left - right): -1.7088
- Intervention cost delta (left - right): 1
- Disruption cost delta (left - right): 13

## Action Counts

- Left: {"IGNORE":183,"RESIZE":8,"MIGRATE":9}
- Right: {"IGNORE":172,"RESIZE":25,"MIGRATE":3}
