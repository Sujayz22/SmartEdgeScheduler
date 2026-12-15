# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-4099-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-4099-predictor_only` (predictor-only)
- Shared seed: `4099`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.7234 | 8.4207 | 60.6942 | 83.0955 | 68.6 | 0 | 0 | 1 | 99.5 | 4 |
| predictor-only | 7.7898 | 9.7623 | 57.0942 | 73.5255 | 47.6 | 0 | 0 | 3 | 98.5 | 16 |

## Delta Notes

- MAE delta (left - right): -1.0664
- RMSE delta (left - right): -1.3416
- Avg battery delta (left - right): 9.57
- Min battery delta (left - right): 21
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -2
- Safety score delta (left - right): 1
- Normal-period MAE delta (left - right): -0.9668
- Post-action MAE delta (left - right): 1.8086
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":196,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
