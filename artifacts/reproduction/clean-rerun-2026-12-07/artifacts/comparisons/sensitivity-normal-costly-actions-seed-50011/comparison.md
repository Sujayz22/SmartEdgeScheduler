# Variant Comparison

- Left run: `sensitivity-normal-costly-actions-seed-50011-main` (main)
- Right run: `sensitivity-normal-costly-actions-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.4809 | 7.9572 | 62.3062 | 81.895 | 69.1 | 0 | 0 | 1 | 99.5 | 2 |
| baseline | 8.483 | 10.5627 | 57.5062 | 62.125 | 25.7 | 0 | 0 | 6 | 97 | 18 |

## Delta Notes

- MAE delta (left - right): -2.0021
- RMSE delta (left - right): -2.6055
- Avg battery delta (left - right): 19.77
- Min battery delta (left - right): 43.4
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -1.6939
- Post-action MAE delta (left - right): -2.4987
- Intervention cost delta (left - right): -16
- Disruption cost delta (left - right): -16

## Action Counts

- Left: {"IGNORE":198,"RESIZE":2,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
