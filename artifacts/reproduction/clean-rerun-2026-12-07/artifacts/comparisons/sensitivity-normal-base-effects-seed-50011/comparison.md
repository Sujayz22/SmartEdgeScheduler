# Variant Comparison

- Left run: `sensitivity-normal-base-effects-seed-50011-main` (main)
- Right run: `sensitivity-normal-base-effects-seed-50011-baseline` (baseline)
- Shared seed: `50011`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.4809 | 7.9572 | 62.3061 | 83.785 | 71.1 | 0 | 0 | 2 | 99.5 | 4 |
| baseline | 8.4829 | 10.5627 | 57.5062 | 71.355 | 43.7 | 0 | 0 | 12 | 97 | 36 |

## Delta Notes

- MAE delta (left - right): -2.002
- RMSE delta (left - right): -2.6055
- Avg battery delta (left - right): 12.43
- Min battery delta (left - right): 27.4
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -10
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -1.6939
- Post-action MAE delta (left - right): -2.4987
- Intervention cost delta (left - right): -32
- Disruption cost delta (left - right): -32

## Action Counts

- Left: {"IGNORE":396,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":364,"RESIZE":36,"MIGRATE":0}
