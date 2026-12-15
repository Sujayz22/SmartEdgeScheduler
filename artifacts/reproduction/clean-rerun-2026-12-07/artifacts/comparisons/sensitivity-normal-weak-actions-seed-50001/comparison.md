# Variant Comparison

- Left run: `sensitivity-normal-weak-actions-seed-50001-main` (main)
- Right run: `sensitivity-normal-weak-actions-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.0474 | 8.8806 | 62.5617 | 77.394 | 61 | 0 | 0 | 6 | 98.5 | 14 |
| baseline | 7.6328 | 9.5335 | 61.2117 | 60.984 | 25.5 | 0 | 0 | 12 | 97 | 50 |

## Delta Notes

- MAE delta (left - right): -0.5854
- RMSE delta (left - right): -0.6529
- Avg battery delta (left - right): 16.41
- Min battery delta (left - right): 35.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 1.5
- Normal-period MAE delta (left - right): -0.7906
- Post-action MAE delta (left - right): 0.2188
- Intervention cost delta (left - right): -36
- Disruption cost delta (left - right): -36

## Action Counts

- Left: {"IGNORE":386,"RESIZE":14,"MIGRATE":0}
- Right: {"IGNORE":350,"RESIZE":50,"MIGRATE":0}
