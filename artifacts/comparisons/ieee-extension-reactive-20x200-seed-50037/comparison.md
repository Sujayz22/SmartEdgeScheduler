# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50037-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50037-baseline` (baseline)
- Shared seed: `50037`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.3469 | 9.0081 | 59.6683 | 80.287 | 62.7 | 0 | 0 | 1 | 99.5 | 7 |
| baseline | 8.1412 | 10.0367 | 56.4506 | 71.0645 | 43.5 | 0 | 0 | 7 | 96.5 | 18 |

## Delta Notes

- MAE delta (left - right): -0.7943
- RMSE delta (left - right): -1.0286
- Avg battery delta (left - right): 9.2225
- Min battery delta (left - right): 19.2
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.8827
- Post-action MAE delta (left - right): 0.8019
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":193,"RESIZE":7,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
