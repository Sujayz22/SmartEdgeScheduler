# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50051-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50051-baseline` (baseline)
- Shared seed: `50051`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8499 | 9.763 | 60.7571 | 77.6995 | 60.6 | 0 | 0 | 3 | 98.5 | 8 |
| baseline | 8.3794 | 10.5419 | 57.5433 | 68.2745 | 40.8 | 0 | 0 | 8 | 96 | 19 |

## Delta Notes

- MAE delta (left - right): -0.5295
- RMSE delta (left - right): -0.7789
- Avg battery delta (left - right): 9.425
- Min battery delta (left - right): 19.8
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -0.5503
- Post-action MAE delta (left - right): 1.3131
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":192,"RESIZE":8,"MIGRATE":0}
- Right: {"IGNORE":181,"RESIZE":19,"MIGRATE":0}
