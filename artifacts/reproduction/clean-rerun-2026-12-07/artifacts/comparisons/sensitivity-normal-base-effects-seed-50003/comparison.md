# Variant Comparison

- Left run: `sensitivity-normal-base-effects-seed-50003-main` (main)
- Right run: `sensitivity-normal-base-effects-seed-50003-baseline` (baseline)
- Shared seed: `50003`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.1198 | 9.2287 | 60.5878 | 78.794 | 62.6 | 0 | 0 | 6 | 98.5 | 16 |
| baseline | 8.0976 | 10.4643 | 57.5962 | 70.3685 | 44.4 | 0 | 0 | 4 | 99 | 36 |

## Delta Notes

- MAE delta (left - right): -0.9778
- RMSE delta (left - right): -1.2356
- Avg battery delta (left - right): 8.4255
- Min battery delta (left - right): 18.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 2
- Safety score delta (left - right): -0.5
- Normal-period MAE delta (left - right): -0.9135
- Post-action MAE delta (left - right): -0.0945
- Intervention cost delta (left - right): -20
- Disruption cost delta (left - right): -20

## Action Counts

- Left: {"IGNORE":388,"RESIZE":10,"MIGRATE":2}
- Right: {"IGNORE":368,"RESIZE":30,"MIGRATE":2}
