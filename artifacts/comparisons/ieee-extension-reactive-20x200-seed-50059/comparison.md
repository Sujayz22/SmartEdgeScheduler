# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50059-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50059-baseline` (baseline)
- Shared seed: `50059`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.4723 | 8.449 | 61.2103 | 82.1175 | 67.8 | 0 | 0 | 1 | 99.5 | 4 |
| baseline | 7.9392 | 9.7567 | 57.6128 | 71.1235 | 46.2 | 0 | 0 | 8 | 96 | 16 |

## Delta Notes

- MAE delta (left - right): -1.4669
- RMSE delta (left - right): -1.3077
- Avg battery delta (left - right): 10.994
- Min battery delta (left - right): 21.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -7
- Safety score delta (left - right): 3.5
- Normal-period MAE delta (left - right): -1.3927
- Post-action MAE delta (left - right): -0.2675
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":196,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
