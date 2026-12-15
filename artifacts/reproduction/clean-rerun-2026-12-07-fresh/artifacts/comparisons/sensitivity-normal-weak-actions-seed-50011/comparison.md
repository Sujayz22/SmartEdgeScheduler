# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50011-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.4693 | 7.9723 | 62.7562 | 83.6145 | 70.9 | 0 | 0 | 1 | 99.5 | 2 |
| baseline | 7.3211 | 9.0132 | 61.3312 | 67.016 | 33.5 | 0 | 0 | 7 | 96.5 | 21 |

## Delta Notes

- MAE delta (left - right): -0.8518
- RMSE delta (left - right): -1.0409
- Avg battery delta (left - right): 16.5985
- Min battery delta (left - right): 37.4
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.9172
- Post-action MAE delta (left - right): -0.1834
- Intervention cost delta (left - right): -19
- Disruption cost delta (left - right): -19

## Action Counts

- Left: {"IGNORE":198,"RESIZE":2,"MIGRATE":0}
- Right: {"IGNORE":179,"RESIZE":21,"MIGRATE":0}
