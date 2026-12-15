# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-1337-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-1337-baseline` (baseline)
- Shared seed: `1337`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.1325 | 9.0521 | 60.3629 | 78.476 | 60.8 | 0 | 0 | 2 | 99 | 8 |
| baseline | 8.217 | 10.3209 | 57.6072 | 72.723 | 45.4 | 0 | 0 | 8 | 96 | 17 |

## Delta Notes

- MAE delta (left - right): -1.0845
- RMSE delta (left - right): -1.2688
- Avg battery delta (left - right): 5.753
- Min battery delta (left - right): 15.4
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.9982
- Post-action MAE delta (left - right): 0.1055
- Intervention cost delta (left - right): -9
- Disruption cost delta (left - right): -9

## Action Counts

- Left: {"IGNORE":192,"RESIZE":8,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
