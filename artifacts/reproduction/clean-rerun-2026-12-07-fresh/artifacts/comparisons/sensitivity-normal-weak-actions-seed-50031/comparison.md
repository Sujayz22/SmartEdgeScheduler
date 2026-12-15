# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50031-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50031-baseline` (baseline)
- Shared seed: `50031`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 5.9593 | 7.5099 | 61.7883 | 80.109 | 65.3 | 0 | 0 | 1 | 99.5 | 5 |
| baseline | 6.896 | 8.5764 | 60.8133 | 69.797 | 39.7 | 0 | 0 | 7 | 96.5 | 18 |

## Delta Notes

- MAE delta (left - right): -0.9367
- RMSE delta (left - right): -1.0665
- Avg battery delta (left - right): 10.312
- Min battery delta (left - right): 25.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -1.1701
- Post-action MAE delta (left - right): 1.8634
- Intervention cost delta (left - right): -13
- Disruption cost delta (left - right): -13

## Action Counts

- Left: {"IGNORE":195,"RESIZE":5,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
