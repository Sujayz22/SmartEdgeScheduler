# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-1337-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-1337-predictor_only` (predictor-only)
- Shared seed: `1337`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.1325 | 9.0521 | 60.3629 | 78.476 | 60.8 | 0 | 0 | 2 | 99 | 8 |
| predictor-only | 7.0942 | 9.161 | 57.3822 | 71.455 | 44 | 0 | 0 | 8 | 96 | 18 |

## Delta Notes

- MAE delta (left - right): 0.0383
- RMSE delta (left - right): -0.1089
- Avg battery delta (left - right): 7.021
- Min battery delta (left - right): 16.8
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): 0.2179
- Post-action MAE delta (left - right): 1.0659
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":192,"RESIZE":8,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
