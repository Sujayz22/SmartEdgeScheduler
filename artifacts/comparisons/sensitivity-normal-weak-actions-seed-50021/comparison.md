# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50021-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50021-baseline` (baseline)
- Shared seed: `50021`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.7326 | 9.6645 | 60.8559 | 73.174 | 52 | 0 | 0 | 2 | 99 | 12 |
| baseline | 8.191 | 9.8981 | 60.1059 | 64.9295 | 32.3 | 0 | 0 | 4 | 98 | 22 |

## Delta Notes

- MAE delta (left - right): -0.4584
- RMSE delta (left - right): -0.2336
- Avg battery delta (left - right): 8.2445
- Min battery delta (left - right): 19.7
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 1
- Normal-period MAE delta (left - right): -1.3303
- Post-action MAE delta (left - right): 1.6744
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":188,"RESIZE":12,"MIGRATE":0}
- Right: {"IGNORE":178,"RESIZE":22,"MIGRATE":0}
