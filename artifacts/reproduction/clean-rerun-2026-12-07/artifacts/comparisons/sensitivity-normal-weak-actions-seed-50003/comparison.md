# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50003-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.0844 | 9.0434 | 62.1378 | 75.103 | 58.1 | 0 | 0 | 6 | 98.5 | 18 |
| baseline | 7.8319 | 9.7059 | 60.8663 | 58.447 | 24.7 | 0 | 0 | 14 | 96.5 | 52 |

## Delta Notes

- MAE delta (left - right): -0.7475
- RMSE delta (left - right): -0.6625
- Avg battery delta (left - right): 16.656
- Min battery delta (left - right): 33.4
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -8
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -1.293
- Post-action MAE delta (left - right): 2.5986
- Intervention cost delta (left - right): -34
- Disruption cost delta (left - right): -34

## Action Counts

- Left: {"IGNORE":386,"RESIZE":12,"MIGRATE":2}
- Right: {"IGNORE":352,"RESIZE":46,"MIGRATE":2}
