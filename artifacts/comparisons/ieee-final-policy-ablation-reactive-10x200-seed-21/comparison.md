# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-21-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-21-predictor_only` (predictor-only)
- Shared seed: `21`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.2191 | 8.7336 | 60.5598 | 81.744 | 68.7 | 0 | 0 | 1 | 99.5 | 4 |
| predictor-only | 7.2518 | 9.1752 | 56.3663 | 71.6475 | 43.9 | 0 | 0 | 5 | 97.5 | 18 |

## Delta Notes

- MAE delta (left - right): -0.0327
- RMSE delta (left - right): -0.4416
- Avg battery delta (left - right): 10.0965
- Min battery delta (left - right): 24.8
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -0.6268
- Post-action MAE delta (left - right): 5.5675
- Intervention cost delta (left - right): -14
- Disruption cost delta (left - right): -14

## Action Counts

- Left: {"IGNORE":196,"RESIZE":4,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
